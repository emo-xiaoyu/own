"""P1 云端自动化 API：定时调度配置、多渠道推送测试、Personal Access Token 管理与外部快捷收集。"""

import secrets
from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, Field
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.workbench import QuickCaptureIn, QuickCaptureOut, quick_capture
from app.core.deps import PAT_PREFIX, get_current_user, get_db, hash_api_token
from app.models.automation import ApiToken, AutomationConfig
from app.models.user import User
from app.services import notification_service, scheduler_service

router = APIRouter(prefix="/automation", tags=["automation"])


def _mask_secret(value: str) -> str:
    s = (value or "").strip()
    if not s:
        return ""
    if len(s) <= 12:
        return s[:3] + "***"
    return s[:8] + "…" + s[-4:]


# ---------- Schemas ----------


class AutomationConfigOut(BaseModel):
    daily_digest_enabled: bool
    daily_digest_hour: int
    weekly_digest_enabled: bool
    weekly_digest_weekday: int
    weekly_digest_hour: int
    todo_reminder_enabled: bool
    todo_reminder_hour: int
    notify_on_coding_done: bool

    notify_channel: str
    webhook_url_set: bool
    webhook_url_masked: str
    telegram_bot_token_set: bool
    telegram_bot_token_masked: str
    telegram_chat_id: str

    last_daily_digest_date: str
    last_weekly_digest_key: str
    last_todo_reminder_date: str
    scheduler: dict


class AutomationConfigIn(BaseModel):
    daily_digest_enabled: bool = False
    daily_digest_hour: int = Field(default=22, ge=0, le=23)
    weekly_digest_enabled: bool = False
    weekly_digest_weekday: int = Field(default=6, ge=0, le=6)
    weekly_digest_hour: int = Field(default=21, ge=0, le=23)
    todo_reminder_enabled: bool = False
    todo_reminder_hour: int = Field(default=9, ge=0, le=23)
    notify_on_coding_done: bool = True

    notify_channel: str = Field(default="none", pattern="^(none|feishu|wecom|telegram|webhook)$")
    webhook_url: str | None = Field(default=None, max_length=1000)
    telegram_bot_token: str | None = Field(default=None, max_length=300)
    telegram_chat_id: str | None = Field(default=None, max_length=120)


class RunJobIn(BaseModel):
    job: str = Field(pattern="^(daily_digest|weekly_digest|todo_reminder)$")


class ApiTokenCreateIn(BaseModel):
    name: str = Field(min_length=1, max_length=120)
    scopes: str = Field(default="capture,read", max_length=200)


class ApiTokenOut(BaseModel):
    id: int
    name: str
    token_prefix: str
    scopes: str
    revoked: bool
    last_used_at: datetime | None
    created_at: datetime

    model_config = {"from_attributes": True}


class ApiTokenCreatedOut(ApiTokenOut):
    token: str  # 仅创建时返回一次明文


class ExternalCaptureIn(BaseModel):
    """面向 iOS 快捷指令 / 浏览器剪藏 / Webhook 的极简速记入参。"""

    text: str = Field(default="", max_length=10000)
    title: str = Field(default="", max_length=300)
    kind: str = Field(default="note", pattern="^(note|todo|learning|project_task|memory)$")
    priority: int = Field(default=1, ge=0, le=2)
    tags: list[str] = Field(default_factory=list)
    project_id: int | None = None


def _to_config_out(cfg: AutomationConfig) -> AutomationConfigOut:
    return AutomationConfigOut(
        daily_digest_enabled=cfg.daily_digest_enabled,
        daily_digest_hour=cfg.daily_digest_hour,
        weekly_digest_enabled=cfg.weekly_digest_enabled,
        weekly_digest_weekday=cfg.weekly_digest_weekday,
        weekly_digest_hour=cfg.weekly_digest_hour,
        todo_reminder_enabled=cfg.todo_reminder_enabled,
        todo_reminder_hour=cfg.todo_reminder_hour,
        notify_on_coding_done=cfg.notify_on_coding_done,
        notify_channel=cfg.notify_channel,
        webhook_url_set=bool(cfg.webhook_url),
        webhook_url_masked=_mask_secret(cfg.webhook_url),
        telegram_bot_token_set=bool(cfg.telegram_bot_token),
        telegram_bot_token_masked=_mask_secret(cfg.telegram_bot_token),
        telegram_chat_id=cfg.telegram_chat_id or "",
        last_daily_digest_date=cfg.last_daily_digest_date or "",
        last_weekly_digest_key=cfg.last_weekly_digest_key or "",
        last_todo_reminder_date=cfg.last_todo_reminder_date or "",
        scheduler=scheduler_service.scheduler_status(),
    )


# ---------- 自动化配置 & 推送测试 ----------


@router.get("/config", response_model=AutomationConfigOut)
async def get_automation_config(
    db: AsyncSession = Depends(get_db),
    _user: User = Depends(get_current_user),
):
    cfg = await notification_service.get_or_create_automation_config(db)
    return _to_config_out(cfg)


@router.put("/config", response_model=AutomationConfigOut)
async def save_automation_config(
    body: AutomationConfigIn,
    db: AsyncSession = Depends(get_db),
    _user: User = Depends(get_current_user),
):
    cfg = await notification_service.get_or_create_automation_config(db)
    cfg.daily_digest_enabled = body.daily_digest_enabled
    cfg.daily_digest_hour = body.daily_digest_hour
    cfg.weekly_digest_enabled = body.weekly_digest_enabled
    cfg.weekly_digest_weekday = body.weekly_digest_weekday
    cfg.weekly_digest_hour = body.weekly_digest_hour
    cfg.todo_reminder_enabled = body.todo_reminder_enabled
    cfg.todo_reminder_hour = body.todo_reminder_hour
    cfg.notify_on_coding_done = body.notify_on_coding_done
    cfg.notify_channel = body.notify_channel

    # 敏感字段留空/不传时保留已保存的值（与 AI 设置页体验一致）
    if body.webhook_url is not None and body.webhook_url.strip():
        cfg.webhook_url = body.webhook_url.strip()
    if body.telegram_bot_token is not None and body.telegram_bot_token.strip():
        cfg.telegram_bot_token = body.telegram_bot_token.strip()
    if body.telegram_chat_id is not None:
        cfg.telegram_chat_id = body.telegram_chat_id.strip()

    await db.commit()
    await db.refresh(cfg)
    return _to_config_out(cfg)


@router.post("/test-notify")
async def test_notification(
    db: AsyncSession = Depends(get_db),
    _user: User = Depends(get_current_user),
):
    cfg = await notification_service.get_or_create_automation_config(db)
    return await notification_service.send_notification(
        cfg,
        title="Kora 云端工作台测试推送",
        body="如果你收到了这条消息，说明 Kora 云端定时复盘、待办晨报和编码任务通知通道已成功打通！",
        event="kora.test",
    )


@router.post("/run-now")
async def trigger_job_now(
    body: RunJobIn,
    db: AsyncSession = Depends(get_db),
    _user: User = Depends(get_current_user),
):
    try:
        return await scheduler_service.run_job_now(db, body.job)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e)) from e


# ---------- Personal Access Tokens（外部快捷收集密钥） ----------


@router.get("/tokens", response_model=list[ApiTokenOut])
async def list_api_tokens(
    db: AsyncSession = Depends(get_db),
    user: User = Depends(get_current_user),
):
    rows = (
        await db.scalars(
            select(ApiToken)
            .where(ApiToken.user_id == user.id)
            .order_by(ApiToken.created_at.desc())
            .limit(50)
        )
    ).all()
    return list(rows)


@router.post("/tokens", response_model=ApiTokenCreatedOut, status_code=status.HTTP_201_CREATED)
async def create_api_token(
    body: ApiTokenCreateIn,
    db: AsyncSession = Depends(get_db),
    user: User = Depends(get_current_user),
):
    raw_token = PAT_PREFIX + secrets.token_urlsafe(30)
    prefix = raw_token[:16] + "…"
    row = ApiToken(
        user_id=user.id,
        name=body.name.strip(),
        token_prefix=prefix,
        token_hash=hash_api_token(raw_token),
        scopes=body.scopes.strip() or "capture,read",
        revoked=False,
    )
    db.add(row)
    await db.commit()
    await db.refresh(row)
    return ApiTokenCreatedOut(
        id=row.id,
        name=row.name,
        token_prefix=row.token_prefix,
        scopes=row.scopes,
        revoked=row.revoked,
        last_used_at=row.last_used_at,
        created_at=row.created_at,
        token=raw_token,
    )


@router.delete("/tokens/{token_id}", status_code=status.HTTP_204_NO_CONTENT)
async def revoke_api_token(
    token_id: int,
    db: AsyncSession = Depends(get_db),
    user: User = Depends(get_current_user),
):
    row = await db.get(ApiToken, token_id)
    if not row or row.user_id != user.id:
        raise HTTPException(status_code=404, detail="API Token 不存在")
    await db.delete(row)
    await db.commit()


# ---------- 外部极简收集入口（iOS 快捷指令 / 浏览器剪藏 / Raycast） ----------


@router.post("/capture", response_model=QuickCaptureOut, status_code=status.HTTP_201_CREATED)
async def external_capture(
    body: ExternalCaptureIn,
    db: AsyncSession = Depends(get_db),
    user: User = Depends(get_current_user),
):
    """支持通过 Personal Access Token (Authorization: Bearer kora_pat_... 或 X-API-Key) 一键收集内容。"""
    payload = QuickCaptureIn(
        kind=body.kind,
        title=body.title.strip(),
        content=body.text.strip(),
        priority=body.priority,
        tags=body.tags or ["快捷收集"],
        project_id=body.project_id,
    )
    return await quick_capture(payload, db=db, _user=user)
