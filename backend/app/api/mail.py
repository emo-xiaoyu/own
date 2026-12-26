"""统一邮箱中心 API：多账号接入（授权码 + Google/Microsoft OAuth2）、聚合收件箱、发信回复、AI 提炼与转待办/笔记。"""

from __future__ import annotations

import json
import logging
from datetime import datetime
from typing import Any
from urllib.parse import quote

from fastapi import APIRouter, Depends, HTTPException, Query, Request, status
from fastapi.responses import RedirectResponse
from pydantic import BaseModel, Field
from sqlalchemy import delete, func, or_, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.deps import get_current_user, get_db
from app.models.mail import MailAccount, MailMessage
from app.models.note import Note
from app.models.todo import Todo
from app.services import knowledge_service
from app.services.llm_helper import complete_text
from app.services.mail_service import (
    PROVIDER_PRESETS,
    MailServiceError,
    build_oauth_authorize_url,
    detect_provider_by_email,
    encrypt_secret,
    exchange_oauth_code,
    list_presets,
    send_account_email,
    sync_account_messages,
    test_account_connection,
)

logger = logging.getLogger("uvicorn.error")

router = APIRouter(prefix="/mail", tags=["mail"])


# ---------- Schemas ----------


class MailAccountCreateIn(BaseModel):
    email_address: str = Field(min_length=3, max_length=240)
    display_name: str = Field(default="", max_length=120)
    provider: str = Field(default="")
    auth_type: str = Field(default="", pattern="^(|password|oauth_google|oauth_microsoft)$")
    color: str = Field(default="", max_length=24)

    imap_host: str = Field(default="", max_length=200)
    imap_port: int | None = Field(default=None, ge=1, le=65535)
    imap_ssl: bool | None = None
    smtp_host: str = Field(default="", max_length=200)
    smtp_port: int | None = Field(default=None, ge=1, le=65535)
    smtp_ssl: bool | None = None
    username: str = Field(default="", max_length=240)
    password: str = Field(default="", max_length=1000)

    oauth_client_id: str = Field(default="", max_length=300)
    oauth_client_secret: str = Field(default="", max_length=1000)
    oauth_tenant_id: str = Field(default="common", max_length=120)

    proxy_url: str = Field(default="", max_length=300)
    enabled: bool = True


class MailAccountUpdateIn(BaseModel):
    display_name: str | None = Field(default=None, max_length=120)
    provider: str | None = Field(default=None, max_length=40)
    auth_type: str | None = Field(default=None, pattern="^(password|oauth_google|oauth_microsoft)$")
    color: str | None = Field(default=None, max_length=24)

    imap_host: str | None = Field(default=None, max_length=200)
    imap_port: int | None = Field(default=None, ge=1, le=65535)
    imap_ssl: bool | None = None
    smtp_host: str | None = Field(default=None, max_length=200)
    smtp_port: int | None = Field(default=None, ge=1, le=65535)
    smtp_ssl: bool | None = None
    username: str | None = Field(default=None, max_length=240)
    password: str | None = Field(default=None, max_length=1000)

    oauth_client_id: str | None = Field(default=None, max_length=300)
    oauth_client_secret: str | None = Field(default=None, max_length=1000)
    oauth_tenant_id: str | None = Field(default=None, max_length=120)

    proxy_url: str | None = Field(default=None, max_length=300)
    enabled: bool | None = None


class MailAccountOut(BaseModel):
    id: int
    email_address: str
    display_name: str
    provider: str
    provider_label: str
    auth_type: str
    color: str
    imap_host: str
    imap_port: int
    imap_ssl: bool
    smtp_host: str
    smtp_port: int
    smtp_ssl: bool
    username: str
    password_set: bool
    oauth_client_id: str
    client_secret_set: bool
    oauth_tenant_id: str
    oauth_connected: bool
    proxy_url: str
    enabled: bool
    unread_count: int = 0
    total_count: int = 0
    last_synced_at: datetime | None = None
    last_error: str = ""
    created_at: datetime
    updated_at: datetime


class MailSyncIn(BaseModel):
    account_id: int | None = None
    limit: int = Field(default=25, ge=1, le=100)


class MailMessagePatchIn(BaseModel):
    is_read: bool | None = None
    is_starred: bool | None = None


class MailSendIn(BaseModel):
    account_id: int
    to: list[str] | str
    cc: list[str] | str = Field(default_factory=list)
    subject: str = Field(default="", max_length=500)
    body_text: str = Field(min_length=1, max_length=100000)
    reply_to_message_id: int | None = None


class MailToTodoIn(BaseModel):
    priority: int = Field(default=1, ge=0, le=2)
    due_date: datetime | None = None


class MailMessageSummaryOut(BaseModel):
    id: int
    account_id: int
    account_email: str
    account_name: str
    account_provider: str
    account_color: str
    remote_uid: str
    folder: str
    subject: str
    sender_name: str
    sender_email: str
    recipients: str
    snippet: str
    is_read: bool
    is_starred: bool
    has_attachments: bool
    has_ai_summary: bool
    linked_todo_id: int | None
    linked_note_id: int | None
    received_at: datetime


class MailMessageDetailOut(MailMessageSummaryOut):
    message_id_header: str
    body_text: str
    body_html: str
    attachments: list[dict[str, Any]]
    ai_summary: str
    created_at: datetime


# ---------- Helpers ----------


def _split_addrs(raw: list[str] | str) -> list[str]:
    if isinstance(raw, list):
        out: list[str] = []
        for item in raw:
            out.extend(p.strip() for p in str(item).replace(";", ",").split(",") if p.strip())
        return out
    return [p.strip() for p in str(raw or "").replace(";", ",").split(",") if p.strip()]


def _account_to_out(
    acc: MailAccount,
    unread_count: int = 0,
    total_count: int = 0,
) -> MailAccountOut:
    preset = PROVIDER_PRESETS.get(acc.provider) or PROVIDER_PRESETS["custom"]
    return MailAccountOut(
        id=acc.id,
        email_address=acc.email_address,
        display_name=acc.display_name or preset["short_label"],
        provider=acc.provider,
        provider_label=preset["short_label"],
        auth_type=acc.auth_type,
        color=acc.color or preset["color"],
        imap_host=acc.imap_host,
        imap_port=acc.imap_port,
        imap_ssl=acc.imap_ssl,
        smtp_host=acc.smtp_host,
        smtp_port=acc.smtp_port,
        smtp_ssl=acc.smtp_ssl,
        username=acc.username or acc.email_address,
        password_set=bool(acc.encrypted_password),
        oauth_client_id=acc.oauth_client_id,
        client_secret_set=bool(acc.encrypted_client_secret),
        oauth_tenant_id=acc.oauth_tenant_id or "common",
        oauth_connected=bool(acc.encrypted_access_token or acc.encrypted_refresh_token),
        proxy_url=acc.proxy_url,
        enabled=acc.enabled,
        unread_count=unread_count,
        total_count=total_count,
        last_synced_at=acc.last_synced_at,
        last_error=acc.last_error or "",
        created_at=acc.created_at,
        updated_at=acc.updated_at,
    )


def _msg_to_summary(msg: MailMessage, acc: MailAccount | None) -> MailMessageSummaryOut:
    preset = PROVIDER_PRESETS.get(acc.provider if acc else "custom") or PROVIDER_PRESETS["custom"]
    return MailMessageSummaryOut(
        id=msg.id,
        account_id=msg.account_id,
        account_email=acc.email_address if acc else "",
        account_name=(acc.display_name or preset["short_label"]) if acc else "邮箱",
        account_provider=acc.provider if acc else "custom",
        account_color=(acc.color or preset["color"]) if acc else "#2563eb",
        remote_uid=msg.remote_uid,
        folder=msg.folder,
        subject=msg.subject or "（无主题）",
        sender_name=msg.sender_name or msg.sender_email,
        sender_email=msg.sender_email,
        recipients=msg.recipients,
        snippet=msg.snippet,
        is_read=msg.is_read,
        is_starred=msg.is_starred,
        has_attachments=msg.has_attachments,
        has_ai_summary=bool(msg.ai_summary),
        linked_todo_id=msg.linked_todo_id,
        linked_note_id=msg.linked_note_id,
        received_at=msg.received_at,
    )


def _msg_to_detail(msg: MailMessage, acc: MailAccount | None) -> MailMessageDetailOut:
    base = _msg_to_summary(msg, acc)
    try:
        attachments = json.loads(msg.attachments_json or "[]")
        if not isinstance(attachments, list):
            attachments = []
    except Exception:
        attachments = []
    return MailMessageDetailOut(
        **base.model_dump(),
        message_id_header=msg.message_id_header,
        body_text=msg.body_text,
        body_html=msg.body_html,
        attachments=attachments,
        ai_summary=msg.ai_summary,
        created_at=msg.created_at,
    )


# ---------- 1. 服务商预设与账号管理 ----------


@router.get("/presets")
async def get_mail_presets(_user=Depends(get_current_user)):
    return list_presets()


@router.get("/accounts", response_model=list[MailAccountOut])
async def list_mail_accounts(
    db: AsyncSession = Depends(get_db),
    _user=Depends(get_current_user),
):
    accounts = (await db.scalars(select(MailAccount).order_by(MailAccount.id.asc()))).all()
    if not accounts:
        return []

    total_rows = (
        await db.execute(
            select(MailMessage.account_id, func.count())
            .where(MailMessage.folder == "INBOX")
            .group_by(MailMessage.account_id)
        )
    ).all()
    unread_rows = (
        await db.execute(
            select(MailMessage.account_id, func.count())
            .where(MailMessage.folder == "INBOX", MailMessage.is_read.is_(False))
            .group_by(MailMessage.account_id)
        )
    ).all()
    totals = {int(aid): int(cnt) for aid, cnt in total_rows}
    unreads = {int(aid): int(cnt) for aid, cnt in unread_rows}

    return [
        _account_to_out(acc, unread_count=unreads.get(acc.id, 0), total_count=totals.get(acc.id, 0))
        for acc in accounts
    ]


@router.post("/accounts", response_model=MailAccountOut, status_code=status.HTTP_201_CREATED)
async def create_mail_account(
    body: MailAccountCreateIn,
    db: AsyncSession = Depends(get_db),
    _user=Depends(get_current_user),
):
    email_addr = body.email_address.strip().lower()
    if "@" not in email_addr:
        raise HTTPException(status_code=400, detail="请输入合法的邮箱地址")

    provider = (body.provider or "").strip().lower()
    if not provider or provider not in PROVIDER_PRESETS:
        provider = detect_provider_by_email(email_addr)
    preset = PROVIDER_PRESETS[provider]

    auth_type = (body.auth_type or "").strip() or preset["default_auth"]
    display_name = body.display_name.strip() or preset["short_label"]

    row = MailAccount(
        email_address=email_addr,
        display_name=display_name,
        provider=provider,
        auth_type=auth_type,
        color=body.color.strip() or preset["color"],
        imap_host=body.imap_host.strip() or preset["imap_host"],
        imap_port=body.imap_port if body.imap_port is not None else preset["imap_port"],
        imap_ssl=body.imap_ssl if body.imap_ssl is not None else preset["imap_ssl"],
        smtp_host=body.smtp_host.strip() or preset["smtp_host"],
        smtp_port=body.smtp_port if body.smtp_port is not None else preset["smtp_port"],
        smtp_ssl=body.smtp_ssl if body.smtp_ssl is not None else preset["smtp_ssl"],
        username=body.username.strip() or email_addr,
        encrypted_password=encrypt_secret(body.password.strip()) if body.password.strip() else "",
        oauth_client_id=body.oauth_client_id.strip(),
        encrypted_client_secret=(
            encrypt_secret(body.oauth_client_secret.strip()) if body.oauth_client_secret.strip() else ""
        ),
        oauth_tenant_id=body.oauth_tenant_id.strip() or "common",
        proxy_url=body.proxy_url.strip(),
        enabled=body.enabled,
    )
    db.add(row)
    await db.commit()
    await db.refresh(row)
    return _account_to_out(row)


@router.patch("/accounts/{account_id}", response_model=MailAccountOut)
async def update_mail_account(
    account_id: int,
    body: MailAccountUpdateIn,
    db: AsyncSession = Depends(get_db),
    _user=Depends(get_current_user),
):
    row = await db.get(MailAccount, account_id)
    if not row:
        raise HTTPException(status_code=404, detail="邮箱账号不存在")

    for field in (
        "display_name",
        "provider",
        "auth_type",
        "color",
        "imap_host",
        "imap_port",
        "imap_ssl",
        "smtp_host",
        "smtp_port",
        "smtp_ssl",
        "username",
        "oauth_client_id",
        "oauth_tenant_id",
        "proxy_url",
        "enabled",
    ):
        val = getattr(body, field)
        if val is not None:
            setattr(row, field, val.strip() if isinstance(val, str) else val)

    if body.password is not None and body.password.strip():
        row.encrypted_password = encrypt_secret(body.password.strip())
    if body.oauth_client_secret is not None and body.oauth_client_secret.strip():
        row.encrypted_client_secret = encrypt_secret(body.oauth_client_secret.strip())

    await db.commit()
    await db.refresh(row)

    unread = (
        await db.scalar(
            select(func.count())
            .select_from(MailMessage)
            .where(
                MailMessage.account_id == row.id,
                MailMessage.folder == "INBOX",
                MailMessage.is_read.is_(False),
            )
        )
        or 0
    )
    total = (
        await db.scalar(
            select(func.count())
            .select_from(MailMessage)
            .where(MailMessage.account_id == row.id, MailMessage.folder == "INBOX")
        )
        or 0
    )
    return _account_to_out(row, unread_count=unread, total_count=total)


@router.delete("/accounts/{account_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_mail_account(
    account_id: int,
    db: AsyncSession = Depends(get_db),
    _user=Depends(get_current_user),
):
    row = await db.get(MailAccount, account_id)
    if not row:
        raise HTTPException(status_code=404, detail="邮箱账号不存在")
    await db.execute(delete(MailMessage).where(MailMessage.account_id == account_id))
    await db.delete(row)
    await db.commit()


@router.post("/accounts/{account_id}/test")
async def test_mail_account(
    account_id: int,
    db: AsyncSession = Depends(get_db),
    _user=Depends(get_current_user),
):
    row = await db.get(MailAccount, account_id)
    if not row:
        raise HTTPException(status_code=404, detail="邮箱账号不存在")
    try:
        return await test_account_connection(db, row)
    except MailServiceError as e:
        raise HTTPException(status_code=400, detail=str(e)) from e


# ---------- 2. Google / Microsoft OAuth 2.0 网页授权 ----------


@router.get("/accounts/{account_id}/oauth-url")
async def get_account_oauth_url(
    account_id: int,
    request: Request,
    redirect_uri: str | None = Query(default=None),
    db: AsyncSession = Depends(get_db),
    _user=Depends(get_current_user),
):
    row = await db.get(MailAccount, account_id)
    if not row:
        raise HTTPException(status_code=404, detail="邮箱账号不存在")

    effective_redirect = (redirect_uri or "").strip()
    if not effective_redirect:
        origin = request.headers.get("origin") or str(request.base_url).rstrip("/")
        effective_redirect = f"{origin.rstrip('/')}/api/mail/oauth/callback"

    try:
        url = build_oauth_authorize_url(row, effective_redirect)
    except MailServiceError as e:
        raise HTTPException(status_code=400, detail=str(e)) from e

    return {
        "account_id": row.id,
        "auth_type": row.auth_type,
        "redirect_uri": effective_redirect,
        "authorize_url": url,
    }


@router.get("/oauth/callback")
async def mail_oauth_callback(
    code: str = Query(default=""),
    state: str = Query(default=""),
    error: str = Query(default=""),
    format: str = Query(default="redirect"),
    db: AsyncSession = Depends(get_db),
):
    """Google / Microsoft OAuth 2.0 授权回调（由加密签名 state 校验绑定账号）。"""
    if error:
        if format == "json":
            raise HTTPException(status_code=400, detail=f"OAuth 授权被拒绝：{error}")
        return RedirectResponse(url=f"/admin/mail?oauth=error&reason={quote(error)}")

    if not code or not state:
        raise HTTPException(status_code=400, detail="缺少 OAuth code 或 state 参数")

    try:
        account = await exchange_oauth_code(db, code=code, state_token=state)
    except MailServiceError as e:
        if format == "json":
            raise HTTPException(status_code=400, detail=str(e)) from e
        return RedirectResponse(url=f"/admin/mail?oauth=error&reason={quote(str(e))}")

    if format == "json":
        return {"ok": True, "account_id": account.id, "email_address": account.email_address}
    return RedirectResponse(url=f"/admin/mail?oauth=connected&account_id={account.id}")


# ---------- 3. 同步、聚合收件箱、检索与发信回复 ----------


@router.post("/sync")
async def sync_mail(
    body: MailSyncIn | None = None,
    db: AsyncSession = Depends(get_db),
    _user=Depends(get_current_user),
):
    payload = body or MailSyncIn()
    if payload.account_id is not None:
        acc = await db.get(MailAccount, payload.account_id)
        if not acc:
            raise HTTPException(status_code=404, detail="邮箱账号不存在")
        targets = [acc]
    else:
        targets = list(
            (
                await db.scalars(
                    select(MailAccount)
                    .where(MailAccount.enabled.is_(True))
                    .order_by(MailAccount.id.asc())
                )
            ).all()
        )

    results = []
    total_fetched = 0
    for acc in targets:
        res = await sync_account_messages(db, acc, limit=payload.limit)
        total_fetched += int(res.get("fetched") or 0)
        results.append(res)

    return {
        "synced_accounts": len(results),
        "total_fetched": total_fetched,
        "results": results,
    }


@router.get("/messages", response_model=list[MailMessageSummaryOut])
async def list_mail_messages(
    account_id: int | None = Query(default=None),
    folder: str = Query(default="INBOX", pattern="^(INBOX|SENT|ALL)$"),
    unread_only: bool = Query(default=False),
    starred_only: bool = Query(default=False),
    q: str = Query(default="", max_length=200),
    limit: int = Query(default=60, ge=1, le=200),
    db: AsyncSession = Depends(get_db),
    _user=Depends(get_current_user),
):
    accounts = {
        a.id: a for a in (await db.scalars(select(MailAccount))).all()
    }
    stmt = select(MailMessage).order_by(MailMessage.received_at.desc(), MailMessage.id.desc()).limit(limit)

    if account_id is not None:
        stmt = stmt.where(MailMessage.account_id == account_id)
    if folder != "ALL":
        stmt = stmt.where(MailMessage.folder == folder)
    if unread_only:
        stmt = stmt.where(MailMessage.is_read.is_(False))
    if starred_only:
        stmt = stmt.where(MailMessage.is_starred.is_(True))
    if q.strip():
        like = f"%{q.strip()}%"
        stmt = stmt.where(
            or_(
                MailMessage.subject.ilike(like),
                MailMessage.sender_name.ilike(like),
                MailMessage.sender_email.ilike(like),
                MailMessage.snippet.ilike(like),
                MailMessage.body_text.ilike(like),
            )
        )

    rows = (await db.scalars(stmt)).all()
    return [_msg_to_summary(m, accounts.get(m.account_id)) for m in rows]


@router.get("/messages/{message_id}", response_model=MailMessageDetailOut)
async def get_mail_message(
    message_id: int,
    mark_read: bool = Query(default=True),
    db: AsyncSession = Depends(get_db),
    _user=Depends(get_current_user),
):
    msg = await db.get(MailMessage, message_id)
    if not msg:
        raise HTTPException(status_code=404, detail="邮件不存在")
    if mark_read and not msg.is_read:
        msg.is_read = True
        await db.commit()
        await db.refresh(msg)
    acc = await db.get(MailAccount, msg.account_id)
    return _msg_to_detail(msg, acc)


@router.patch("/messages/{message_id}", response_model=MailMessageDetailOut)
async def patch_mail_message(
    message_id: int,
    body: MailMessagePatchIn,
    db: AsyncSession = Depends(get_db),
    _user=Depends(get_current_user),
):
    msg = await db.get(MailMessage, message_id)
    if not msg:
        raise HTTPException(status_code=404, detail="邮件不存在")
    if body.is_read is not None:
        msg.is_read = body.is_read
    if body.is_starred is not None:
        msg.is_starred = body.is_starred
    await db.commit()
    await db.refresh(msg)
    acc = await db.get(MailAccount, msg.account_id)
    return _msg_to_detail(msg, acc)


@router.delete("/messages/{message_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_mail_message(
    message_id: int,
    db: AsyncSession = Depends(get_db),
    _user=Depends(get_current_user),
):
    msg = await db.get(MailMessage, message_id)
    if not msg:
        raise HTTPException(status_code=404, detail="邮件不存在")
    await db.delete(msg)
    await db.commit()


@router.post("/send", response_model=MailMessageDetailOut, status_code=status.HTTP_201_CREATED)
async def send_mail(
    body: MailSendIn,
    db: AsyncSession = Depends(get_db),
    _user=Depends(get_current_user),
):
    acc = await db.get(MailAccount, body.account_id)
    if not acc:
        raise HTTPException(status_code=404, detail="发件邮箱账号不存在")

    reply_msg: MailMessage | None = None
    if body.reply_to_message_id is not None:
        reply_msg = await db.get(MailMessage, body.reply_to_message_id)

    to_list = _split_addrs(body.to)
    cc_list = _split_addrs(body.cc)
    try:
        sent = await send_account_email(
            db,
            acc,
            to_addrs=to_list,
            cc_addrs=cc_list,
            subject=body.subject,
            body_text=body.body_text,
            reply_to_msg=reply_msg,
        )
    except MailServiceError as e:
        raise HTTPException(status_code=400, detail=str(e)) from e

    return _msg_to_detail(sent, acc)


# ---------- 4. 工作台深度闭环：AI 提炼、一键转待办、一键归档 RAG 笔记 ----------


def _fallback_mail_triage(msg: MailMessage) -> str:
    body = (msg.body_text or msg.snippet or "").strip()
    lines = [ln.strip() for ln in body.splitlines() if ln.strip()]
    key_points = lines[:3] if lines else ["邮件正文较短，请查看原文确认细节。"]
    bullets = "\n".join(f"- {pt[:140]}" for pt in key_points)
    att_hint = "\n- **附件提醒**：该邮件包含附件，请核对附件材料。" if msg.has_attachments else ""
    return (
        f"**核心摘要**：来自 `{msg.sender_name or msg.sender_email}` 的邮件《{msg.subject}》。\n"
        f"{bullets}{att_hint}\n"
        f"- **建议动作**：如需跟进可点击「一键转待办」，重要资料可「转存 RAG 笔记」。"
    )


@router.post("/messages/{message_id}/ai-triage")
async def ai_triage_mail_message(
    message_id: int,
    db: AsyncSession = Depends(get_db),
    _user=Depends(get_current_user),
):
    """使用 AI 提炼邮件核心意图、关键截止时间与待办行动项（未配置大模型时自动结构化兜底）。"""
    msg = await db.get(MailMessage, message_id)
    if not msg:
        raise HTTPException(status_code=404, detail="邮件不存在")

    system_prompt = (
        "你是 Kora 云端个人工作台的邮件智能分拣助手。"
        "请用简洁清晰的中文 Markdown（不超过 180 字）提炼这封邮件：\n"
        "1. **核心结论**（一句话说明来信意图）\n"
        "2. **待办/关键时间**（如有需要回复、审批、会议或截止日期请列出；无则写无需行动）"
    )
    user_prompt = (
        f"主题：{msg.subject}\n"
        f"发件人：{msg.sender_name} <{msg.sender_email}>\n"
        f"时间：{msg.received_at.isoformat() if msg.received_at else ''}\n"
        f"正文：\n{(msg.body_text or msg.snippet or '')[:4000]}"
    )

    ai_text = await complete_text(system_prompt, user_prompt, temperature=0.2)
    msg.ai_summary = (ai_text or _fallback_mail_triage(msg)).strip()
    await db.commit()
    return {
        "message_id": msg.id,
        "ai_summary": msg.ai_summary,
    }


@router.post("/messages/{message_id}/to-todo")
async def convert_mail_to_todo(
    message_id: int,
    body: MailToTodoIn | None = None,
    db: AsyncSession = Depends(get_db),
    _user=Depends(get_current_user),
):
    """将邮件一键转化为 Kora 待办事项并双向关联。"""
    msg = await db.get(MailMessage, message_id)
    if not msg:
        raise HTTPException(status_code=404, detail="邮件不存在")
    acc = await db.get(MailAccount, msg.account_id)
    opts = body or MailToTodoIn()

    summary_block = msg.ai_summary or msg.snippet or (msg.body_text or "")[:300]
    notes_text = (
        f"来源邮箱：{acc.email_address if acc else ''}\n"
        f"发件人：{msg.sender_name} <{msg.sender_email}>\n"
        f"收件时间：{msg.received_at.strftime('%Y-%m-%d %H:%M') if msg.received_at else ''}\n\n"
        f"{summary_block}"
    ).strip()

    todo = Todo(
        title=f"[邮件] {msg.subject or '无主题邮件'}"[:300],
        notes=notes_text[:4000],
        priority=opts.priority,
        due_date=opts.due_date,
        done=False,
    )
    db.add(todo)
    await db.flush()
    msg.linked_todo_id = todo.id
    msg.is_read = True
    await db.commit()
    await db.refresh(todo)

    return {
        "todo_id": todo.id,
        "title": todo.title,
        "message": f"已转化为待办「{todo.title}」（#{todo.id}）",
    }


@router.post("/messages/{message_id}/to-note")
async def convert_mail_to_note(
    message_id: int,
    db: AsyncSession = Depends(get_db),
    _user=Depends(get_current_user),
):
    """将重要邮件一键归档为 Kora 知识库笔记，并自动建立 RAG 向量索引。"""
    msg = await db.get(MailMessage, message_id)
    if not msg:
        raise HTTPException(status_code=404, detail="邮件不存在")
    acc = await db.get(MailAccount, msg.account_id)
    preset = PROVIDER_PRESETS.get(acc.provider if acc else "custom") or PROVIDER_PRESETS["custom"]

    md_sections = [
        f"> **发件人**：{msg.sender_name} `<{msg.sender_email}>`",
        f"> **所属邮箱**：`{acc.email_address if acc else ''}`（{preset['short_label']}）",
        f"> **时间**：{msg.received_at.strftime('%Y-%m-%d %H:%M:%S UTC') if msg.received_at else ''}",
    ]
    if msg.ai_summary:
        md_sections.extend(["", "## AI 智能提炼", msg.ai_summary])
    md_sections.extend(["", "## 邮件正文", (msg.body_text or msg.snippet or "（无正文）").strip()])

    note = Note(
        title=(msg.subject or "邮件归档")[:200],
        content_md="\n".join(md_sections),
        tags=["邮件归档", preset["short_label"]],
        is_public=False,
    )
    db.add(note)
    await db.flush()
    msg.linked_note_id = note.id
    msg.is_read = True
    await db.commit()
    await db.refresh(note)

    try:
        await knowledge_service.index_note_safe(note)
    except Exception as e:  # noqa: BLE001
        logger.warning("[mail] 邮件归档笔记后 RAG 索引失败：%s", e)

    return {
        "note_id": note.id,
        "title": note.title,
        "message": f"已归档为笔记《{note.title}》（#{note.id}）并同步 RAG 知识库",
    }
