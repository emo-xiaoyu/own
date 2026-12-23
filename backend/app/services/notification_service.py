"""多渠道云端通知服务：支持飞书、企业微信、Telegram Bot 与通用 JSON Webhook。"""

import logging
from datetime import datetime, timezone

import httpx
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.automation import AutomationConfig

logger = logging.getLogger("uvicorn.error")


async def get_or_create_automation_config(db: AsyncSession) -> AutomationConfig:
    cfg = await db.get(AutomationConfig, 1)
    if cfg is None:
        cfg = AutomationConfig(id=1)
        db.add(cfg)
        await db.commit()
        await db.refresh(cfg)
    return cfg


def _is_valid_http_url(url: str) -> bool:
    u = (url or "").strip()
    return u.startswith("https://") or u.startswith("http://")


async def send_notification(
    cfg: AutomationConfig,
    title: str,
    body: str,
    event: str = "kora.notice",
) -> dict:
    """按配置的通道发送一条推送消息，返回 {ok: bool, channel: str, detail: str}。"""
    channel = (cfg.notify_channel or "none").strip().lower()
    if channel == "none":
        return {"ok": False, "channel": "none", "detail": "未启用推送通道"}

    clean_title = (title or "Kora 云端工作台通知").strip()[:200]
    clean_body = (body or "").strip()[:3500]

    try:
        async with httpx.AsyncClient(timeout=15.0) as client:
            if channel == "feishu":
                if not _is_valid_http_url(cfg.webhook_url):
                    return {"ok": False, "channel": channel, "detail": "飞书 Webhook URL 未配置或格式无效"}
                resp = await client.post(
                    cfg.webhook_url.strip(),
                    json={
                        "msg_type": "text",
                        "content": {"text": f"【{clean_title}】\n\n{clean_body}"},
                    },
                )
                resp.raise_for_status()
                return {"ok": True, "channel": channel, "detail": "飞书推送成功"}

            if channel == "wecom":
                if not _is_valid_http_url(cfg.webhook_url):
                    return {"ok": False, "channel": channel, "detail": "企业微信 Webhook URL 未配置或格式无效"}
                resp = await client.post(
                    cfg.webhook_url.strip(),
                    json={
                        "msg_type": "markdown",
                        "markdown": {"content": f"### {clean_title}\n{clean_body}"},
                    },
                )
                resp.raise_for_status()
                return {"ok": True, "channel": channel, "detail": "企业微信推送成功"}

            if channel == "telegram":
                token = (cfg.telegram_bot_token or "").strip()
                chat_id = (cfg.telegram_chat_id or "").strip()
                if not token or not chat_id:
                    return {"ok": False, "channel": channel, "detail": "请先填写 Telegram Bot Token 和 Chat ID"}
                resp = await client.post(
                    f"https://api.telegram.org/bot{token}/sendMessage",
                    json={
                        "chat_id": chat_id,
                        "text": f"【{clean_title}】\n\n{clean_body}",
                        "disable_web_page_preview": True,
                    },
                )
                resp.raise_for_status()
                return {"ok": True, "channel": channel, "detail": "Telegram 推送成功"}

            if channel == "webhook":
                if not _is_valid_http_url(cfg.webhook_url):
                    return {"ok": False, "channel": channel, "detail": "通用 Webhook URL 未配置或格式无效"}
                resp = await client.post(
                    cfg.webhook_url.strip(),
                    json={
                        "event": event,
                        "title": clean_title,
                        "content": clean_body,
                        "timestamp": datetime.now(timezone.utc).isoformat(),
                    },
                )
                resp.raise_for_status()
                return {"ok": True, "channel": channel, "detail": f"Webhook 推送成功（HTTP {resp.status_code}）"}

            return {"ok": False, "channel": channel, "detail": f"不支持的推送通道：{channel}"}
    except Exception as e:  # noqa: BLE001
        logger.warning("[notify] 通道 %s 推送失败：%s", channel, e)
        return {"ok": False, "channel": channel, "detail": f"推送失败：{e}"}


async def notify_coding_event(title: str, body: str) -> None:
    """编码 Agent 完成/提 PR 时的静默通知钩子，失败不阻塞主流程。"""
    from app.db.session import SessionLocal

    try:
        async with SessionLocal() as db:
            cfg = await get_or_create_automation_config(db)
            if not cfg.notify_on_coding_done or cfg.notify_channel == "none":
                return
            await send_notification(cfg, title=title, body=body, event="kora.coding.done")
    except Exception as e:  # noqa: BLE001
        logger.warning("[notify] 编码事件推送异常：%s", e)
