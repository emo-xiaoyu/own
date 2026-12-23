"""云端轻量定时调度器（零外部依赖，适合 2c2g 单机长期运行）。

基于北京时间（UTC+8），每 60 秒检查一次：
  1. 每日自动复盘 + 推送
  2. 每周自动复盘 + 推送
  3. 每日待办晨报提醒（高优或临期未完成事项）+ 推送
"""

import asyncio
import logging
from datetime import datetime, timedelta, timezone

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.session import SessionLocal
from app.models.todo import Todo
from app.services import digest_service, notification_service

logger = logging.getLogger("uvicorn.error")

BJ_TZ = timezone(timedelta(hours=8))
_scheduler_task: asyncio.Task | None = None
_last_tick_at: datetime | None = None


def _ensure_utc(dt: datetime) -> datetime:
    return dt.replace(tzinfo=timezone.utc) if dt.tzinfo is None else dt.astimezone(timezone.utc)


def scheduler_status() -> dict:
    running = _scheduler_task is not None and not _scheduler_task.done()
    return {
        "running": running,
        "last_tick_at": _last_tick_at.isoformat() if _last_tick_at else None,
        "timezone": "Asia/Shanghai (UTC+8)",
    }


async def build_todo_reminder_message(db: AsyncSession, now_bj: datetime | None = None) -> tuple[str, str, int]:
    """汇总未完成的高优待办与 24 小时内到期/已逾期事项。"""
    now_local = now_bj or datetime.now(BJ_TZ)
    now_utc = now_local.astimezone(timezone.utc)
    soon_cutoff = now_utc + timedelta(hours=24)

    todos = (
        await db.scalars(
            select(Todo)
            .where(Todo.done.is_(False))
            .order_by(Todo.priority.desc(), Todo.due_date.asc().nulls_last(), Todo.created_at.desc())
            .limit(40)
        )
    ).all()

    overdue = []
    due_soon = []
    high_prio = []
    for t in todos:
        if t.due_date:
            due_utc = _ensure_utc(t.due_date)
            if due_utc < now_utc:
                overdue.append(t)
                continue
            if due_utc <= soon_cutoff:
                due_soon.append(t)
                continue
        if t.priority == 2:
            high_prio.append(t)

    title = f"Kora 待办晨报 · {now_local.strftime('%m/%d')}（未完成 {len(todos)} 项）"
    lines = []
    if overdue:
        lines.append("⚠️ 已逾期：")
        lines.extend(f"- {t.title}（截止 {t.due_date.strftime('%m-%d %H:%M')}）" for t in overdue[:6])
    if due_soon:
        lines.append("⏰ 24h 内到期：")
        lines.extend(f"- {t.title}（截止 {t.due_date.strftime('%m-%d %H:%M')}）" for t in due_soon[:6])
    if high_prio:
        lines.append("🔥 高优先级：")
        lines.extend(f"- {t.title}" for t in high_prio[:6])
    if not lines:
        if todos:
            lines.append("今日暂无逾期或紧急待办，当前待处理前 5 项：")
            lines.extend(f"- {t.title}" for t in todos[:5])
        else:
            lines.append("今日待办已全部清空，保持节奏 ✨")
    return title, "\n".join(lines), len(todos)


async def run_job_now(db: AsyncSession, job: str, now_bj: datetime | None = None) -> dict:
    """立即执行某项自动化任务（供手动触发 API 与定时循环共用）。"""
    now_local = now_bj or datetime.now(BJ_TZ)
    cfg = await notification_service.get_or_create_automation_config(db)

    if job == "daily_digest":
        digest = await digest_service.generate_and_save_digest(db, kind="daily", days=1)
        cfg.last_daily_digest_date = now_local.strftime("%Y-%m-%d")
        await db.commit()
        notify = await notification_service.send_notification(
            cfg,
            title=f"Kora {digest.title}",
            body=digest.summary_md[:1800],
            event="kora.digest.daily",
        )
        return {"job": job, "digest_id": digest.id, "title": digest.title, "notify": notify}

    if job == "weekly_digest":
        digest = await digest_service.generate_and_save_digest(db, kind="weekly", days=7)
        iso = now_local.isocalendar()
        cfg.last_weekly_digest_key = f"{iso.year}-W{iso.week:02d}"
        await db.commit()
        notify = await notification_service.send_notification(
            cfg,
            title=f"Kora {digest.title}",
            body=digest.summary_md[:1800],
            event="kora.digest.weekly",
        )
        return {"job": job, "digest_id": digest.id, "title": digest.title, "notify": notify}

    if job == "todo_reminder":
        title, body, count = await build_todo_reminder_message(db, now_bj=now_local)
        cfg.last_todo_reminder_date = now_local.strftime("%Y-%m-%d")
        await db.commit()
        notify = await notification_service.send_notification(
            cfg,
            title=title,
            body=body,
            event="kora.todo.reminder",
        )
        return {"job": job, "pending_count": count, "title": title, "notify": notify}

    raise ValueError(f"未知自动化任务：{job}")


async def run_tick(db: AsyncSession, now_bj: datetime | None = None) -> list[str]:
    """执行一次调度检查，返回本次实际触发的任务名列表（幂等、可直接单测）。"""
    global _last_tick_at
    now_local = now_bj or datetime.now(BJ_TZ)
    _last_tick_at = now_local

    cfg = await notification_service.get_or_create_automation_config(db)
    triggered: list[str] = []

    today_key = now_local.strftime("%Y-%m-%d")
    iso = now_local.isocalendar()
    week_key = f"{iso.year}-W{iso.week:02d}"

    if (
        cfg.daily_digest_enabled
        and now_local.hour >= cfg.daily_digest_hour
        and cfg.last_daily_digest_date != today_key
    ):
        await run_job_now(db, "daily_digest", now_bj=now_local)
        triggered.append("daily_digest")

    if (
        cfg.weekly_digest_enabled
        and now_local.weekday() == cfg.weekly_digest_weekday
        and now_local.hour >= cfg.weekly_digest_hour
        and cfg.last_weekly_digest_key != week_key
    ):
        await run_job_now(db, "weekly_digest", now_bj=now_local)
        triggered.append("weekly_digest")

    if (
        cfg.todo_reminder_enabled
        and now_local.hour >= cfg.todo_reminder_hour
        and cfg.last_todo_reminder_date != today_key
    ):
        await run_job_now(db, "todo_reminder", now_bj=now_local)
        triggered.append("todo_reminder")

    return triggered


async def _loop() -> None:
    logger.info("[scheduler] Kora 云端定时调度器已启动（UTC+8，每 60s 轮询）")
    while True:
        try:
            async with SessionLocal() as db:
                triggered = await run_tick(db)
                if triggered:
                    logger.info("[scheduler] 已触发定时任务：%s", ", ".join(triggered))
        except asyncio.CancelledError:
            logger.info("[scheduler] 云端定时调度器已停止")
            raise
        except Exception as e:  # noqa: BLE001
            logger.warning("[scheduler] 轮询异常（将在下个周期重试）：%s", e)
        await asyncio.sleep(60)


def start_scheduler() -> None:
    global _scheduler_task
    if _scheduler_task is None or _scheduler_task.done():
        _scheduler_task = asyncio.create_task(_loop())


async def stop_scheduler() -> None:
    global _scheduler_task
    if _scheduler_task is not None and not _scheduler_task.done():
        _scheduler_task.cancel()
        try:
            await _scheduler_task
        except asyncio.CancelledError:
            pass
    _scheduler_task = None
