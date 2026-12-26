"""统一邮箱引擎服务：Fernet 凭证加密、主流邮箱预设、IMAP/SMTP（含代理与网易 ID 握手）、Google/Microsoft OAuth2。"""

from __future__ import annotations

import asyncio
import base64
import email
import email.policy
import hashlib
import html as html_lib
import imaplib
import json
import logging
import re
import smtplib
import socket
import ssl
import uuid
from datetime import datetime, timedelta, timezone
from email.header import decode_header
from email.message import EmailMessage
from email.utils import formataddr, formatdate, getaddresses, make_msgid, parseaddr, parsedate_to_datetime
from typing import Any
from urllib.parse import urlencode, urlparse

import httpx
import jwt
from cryptography.fernet import Fernet, InvalidToken
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import settings
from app.models.mail import MailAccount, MailMessage

logger = logging.getLogger("uvicorn.error")

# 注册 RFC 2971 IMAP ID 指令（网易 163/126/yeah 防 Unsafe Login 拦截必需）
imaplib.Commands.setdefault("ID", ("NONAUTH", "AUTH", "SELECTED"))


class MailServiceError(RuntimeError):
    """邮箱连接、鉴权、同步或发信异常（可直接向前端展示可读原因）。"""


# ---------- 1. Fernet 对称加密（基于 JWT_SECRET 派生 32 字节密钥，无需额外环境变量） ----------


def _get_fernet() -> Fernet:
    digest = hashlib.sha256(settings.jwt_secret.encode("utf-8")).digest()
    return Fernet(base64.urlsafe_b64encode(digest))


def encrypt_secret(plain: str) -> str:
    if not plain:
        return ""
    return _get_fernet().encrypt(plain.encode("utf-8")).decode("utf-8")


def decrypt_secret(token: str) -> str:
    if not token:
        return ""
    try:
        return _get_fernet().decrypt(token.encode("utf-8")).decode("utf-8")
    except (InvalidToken, ValueError):
        return ""


# ---------- 2. 主流邮箱服务商预设 ----------

PROVIDER_PRESETS: dict[str, dict[str, Any]] = {
    "gmail": {
        "key": "gmail",
        "label": "Google Gmail",
        "short_label": "Gmail",
        "domains": ["gmail.com", "googlemail.com"],
        "color": "#ea4335",
        "imap_host": "imap.gmail.com",
        "imap_port": 993,
        "imap_ssl": True,
        "smtp_host": "smtp.gmail.com",
        "smtp_port": 465,
        "smtp_ssl": True,
        "supported_auth": ["password", "oauth_google"],
        "default_auth": "password",
        "guide": (
            "支持两种方式：① 开启 Google 两步验证后生成 16 位「应用专用密码」直连；"
            "② 填入 Google Cloud OAuth 2.0 Client ID 与 Secret 走网页授权（Gmail API）。"
            "若部署在国内云服务器，建议配置 HTTP 出站代理（如 http://127.0.0.1:7890）。"
        ),
    },
    "qq": {
        "key": "qq",
        "label": "腾讯 QQ 邮箱 / Foxmail",
        "short_label": "QQ 邮箱",
        "domains": ["qq.com", "foxmail.com", "vip.qq.com"],
        "color": "#0284c7",
        "imap_host": "imap.qq.com",
        "imap_port": 993,
        "imap_ssl": True,
        "smtp_host": "smtp.qq.com",
        "smtp_port": 465,
        "smtp_ssl": True,
        "supported_auth": ["password"],
        "default_auth": "password",
        "guide": (
            "前往 QQ 邮箱网页版 → 设置 → 账号 → 开启「IMAP/SMTP 服务」，"
            "生成 16 位授权码填入密码栏（请勿填写 QQ 登录密码）。"
        ),
    },
    "netease_163": {
        "key": "netease_163",
        "label": "网易 163 邮箱",
        "short_label": "网易 163",
        "domains": ["163.com"],
        "color": "#dc2626",
        "imap_host": "imap.163.com",
        "imap_port": 993,
        "imap_ssl": True,
        "smtp_host": "smtp.163.com",
        "smtp_port": 465,
        "smtp_ssl": True,
        "supported_auth": ["password"],
        "default_auth": "password",
        "guide": (
            "进入 163 邮箱 → 设置 → POP3/SMTP/IMAP → 开启「IMAP/SMTP 服务」并填写客户端授权密码。"
            "已内置网易 RFC 2971 IMAP ID 握手，自动放行 Unsafe Login 校验。"
        ),
    },
    "netease_126": {
        "key": "netease_126",
        "label": "网易 126 邮箱",
        "short_label": "网易 126",
        "domains": ["126.com"],
        "color": "#059669",
        "imap_host": "imap.126.com",
        "imap_port": 993,
        "imap_ssl": True,
        "smtp_host": "smtp.126.com",
        "smtp_port": 465,
        "smtp_ssl": True,
        "supported_auth": ["password"],
        "default_auth": "password",
        "guide": (
            "进入 126 邮箱 → 设置 → POP3/SMTP/IMAP → 开启「IMAP/SMTP 服务」并填写客户端授权密码"
            "（已内置网易 IMAP ID 握手防拦截）。"
        ),
    },
    "netease_yeah": {
        "key": "netease_yeah",
        "label": "网易 Yeah.net",
        "short_label": "Yeah.net",
        "domains": ["yeah.net"],
        "color": "#d97706",
        "imap_host": "imap.yeah.net",
        "imap_port": 993,
        "imap_ssl": True,
        "smtp_host": "smtp.yeah.net",
        "smtp_port": 465,
        "smtp_ssl": True,
        "supported_auth": ["password"],
        "default_auth": "password",
        "guide": "进入 Yeah.net 邮箱开启 IMAP/SMTP 服务并填写客户端授权码（已内置网易 IMAP ID 握手）。",
    },
    "outlook": {
        "key": "outlook",
        "label": "微软 Outlook / Hotmail / 365",
        "short_label": "Outlook",
        "domains": ["outlook.com", "hotmail.com", "live.com", "msn.com"],
        "color": "#2563eb",
        "imap_host": "outlook.office365.com",
        "imap_port": 993,
        "imap_ssl": True,
        "smtp_host": "smtp.office365.com",
        "smtp_port": 587,
        "smtp_ssl": False,
        "supported_auth": ["oauth_microsoft", "password"],
        "default_auth": "oauth_microsoft",
        "guide": (
            "微软已对个人 @outlook.com / @hotmail.com 全面停用密码版 IMAP，推荐使用「Microsoft OAuth 2.0」"
            "通过 Graph API 网页授权接入；企业 Microsoft 365 若开启了应用密码也可切换为密码模式。"
        ),
    },
    "icloud": {
        "key": "icloud",
        "label": "Apple iCloud 邮箱",
        "short_label": "iCloud",
        "domains": ["icloud.com", "me.com", "mac.com"],
        "color": "#0ea5e9",
        "imap_host": "imap.mail.me.com",
        "imap_port": 993,
        "imap_ssl": True,
        "smtp_host": "smtp.mail.me.com",
        "smtp_port": 587,
        "smtp_ssl": False,
        "supported_auth": ["password"],
        "default_auth": "password",
        "guide": "前往 appleid.apple.com → 登录和安全 → 生成「App 专用密码」（xxxx-xxxx-xxxx-xxxx）接入。",
    },
    "custom": {
        "key": "custom",
        "label": "企业邮箱 / 自定义 IMAP",
        "short_label": "企业邮箱",
        "domains": [],
        "color": "#475569",
        "imap_host": "",
        "imap_port": 993,
        "imap_ssl": True,
        "smtp_host": "",
        "smtp_port": 465,
        "smtp_ssl": True,
        "supported_auth": ["password"],
        "default_auth": "password",
        "guide": "适用于腾讯企业邮、阿里企业邮、飞书邮箱或自建 Postfix/Dovecot 等任意标准 IMAP/SMTP 服务器。",
    },
}


def detect_provider_by_email(email_address: str) -> str:
    domain = (email_address or "").strip().lower().split("@")[-1]
    if not domain:
        return "custom"
    for key, preset in PROVIDER_PRESETS.items():
        if domain in preset["domains"]:
            return key
    return "custom"


def list_presets() -> list[dict[str, Any]]:
    return list(PROVIDER_PRESETS.values())


# ---------- 3. HTTP CONNECT 代理隧道与 IMAP / SMTP 连接封装 ----------


def _open_tcp_socket(host: str, port: int, proxy_url: str = "", timeout: float = 20.0) -> socket.socket:
    """支持直连或经由 http://[user:pass@]proxy_host:proxy_port 发起 CONNECT 隧道。"""
    clean_proxy = (proxy_url or "").strip()
    if not clean_proxy:
        return socket.create_connection((host, port), timeout=timeout)

    parsed = urlparse(clean_proxy)
    if parsed.scheme not in ("http", "https") or not parsed.hostname or not parsed.port:
        raise MailServiceError(f"仅支持 http://host:port 格式的出站代理：{clean_proxy}")

    sock = socket.create_connection((parsed.hostname, parsed.port), timeout=timeout)
    try:
        headers = [
            f"CONNECT {host}:{port} HTTP/1.1",
            f"Host: {host}:{port}",
            "Proxy-Connection: Keep-Alive",
        ]
        if parsed.username:
            raw_cred = f"{parsed.username}:{parsed.password or ''}".encode("utf-8")
            b64_cred = base64.b64encode(raw_cred).decode("ascii")
            headers.append(f"Proxy-Authorization: Basic {b64_cred}")
        req = "\r\n".join(headers) + "\r\n\r\n"
        sock.sendall(req.encode("ascii"))

        buf = b""
        while b"\r\n\r\n" not in buf:
            chunk = sock.recv(1024)
            if not chunk:
                raise MailServiceError("代理服务器提前断开了 CONNECT 握手连接")
            buf += chunk
            if len(buf) > 16384:
                raise MailServiceError("代理服务器返回了异常过长的响应头")

        status_line = buf.split(b"\r\n", 1)[0].decode("latin-1", errors="replace")
        if not (status_line.startswith("HTTP/1.1 200") or status_line.startswith("HTTP/1.0 200")):
            raise MailServiceError(f"代理 CONNECT 隧道握手失败：{status_line}")
        return sock
    except Exception:
        sock.close()
        raise


class _ProxiedIMAP4(imaplib.IMAP4):
    def __init__(self, host: str, port: int, proxy_url: str, timeout: float = 20.0):
        self._proxy_url = proxy_url
        super().__init__(host=host, port=port, timeout=timeout)

    def _create_socket(self, timeout: float | None = None) -> socket.socket:
        return _open_tcp_socket(self.host, self.port, self._proxy_url, timeout or 20.0)


class _ProxiedIMAP4_SSL(imaplib.IMAP4_SSL):
    def __init__(
        self,
        host: str,
        port: int,
        proxy_url: str,
        ssl_context: ssl.SSLContext | None = None,
        timeout: float = 20.0,
    ):
        self._proxy_url = proxy_url
        super().__init__(host=host, port=port, ssl_context=ssl_context, timeout=timeout)

    def _create_socket(self, timeout: float | None = None) -> socket.socket:
        raw_sock = _open_tcp_socket(self.host, self.port, self._proxy_url, timeout or 20.0)
        return self.ssl_context.wrap_socket(raw_sock, server_hostname=self.host)


class _ProxiedSMTP(smtplib.SMTP):
    def __init__(self, host: str, port: int, proxy_url: str, timeout: float = 20.0):
        self._proxy_url = proxy_url
        super().__init__(host=host, port=port, timeout=timeout)

    def _get_socket(self, host: str, port: int, timeout: float) -> socket.socket:
        return _open_tcp_socket(host, port, self._proxy_url, timeout or 20.0)


class _ProxiedSMTP_SSL(smtplib.SMTP_SSL):
    def __init__(
        self,
        host: str,
        port: int,
        proxy_url: str,
        context: ssl.SSLContext | None = None,
        timeout: float = 20.0,
    ):
        self._proxy_url = proxy_url
        super().__init__(host=host, port=port, context=context, timeout=timeout)

    def _get_socket(self, host: str, port: int, timeout: float) -> socket.socket:
        raw_sock = _open_tcp_socket(host, port, self._proxy_url, timeout or 20.0)
        return self.context.wrap_socket(raw_sock, server_hostname=host)


def _open_imap_client(account: MailAccount):
    host = (account.imap_host or "").strip()
    port = int(account.imap_port or (993 if account.imap_ssl else 143))
    if not host:
        raise MailServiceError("未填写 IMAP 服务器地址")

    proxy = (account.proxy_url or "").strip()
    ctx = ssl.create_default_context()
    if account.imap_ssl:
        if proxy:
            return _ProxiedIMAP4_SSL(host, port, proxy_url=proxy, ssl_context=ctx, timeout=20.0)
        return imaplib.IMAP4_SSL(host, port, ssl_context=ctx, timeout=20.0)

    if proxy:
        conn = _ProxiedIMAP4(host, port, proxy_url=proxy, timeout=20.0)
    else:
        conn = imaplib.IMAP4(host, port, timeout=20.0)
    try:
        conn.starttls(ssl_context=ctx)
    except Exception:
        pass
    return conn


def _open_smtp_client(account: MailAccount):
    host = (account.smtp_host or "").strip()
    port = int(account.smtp_port or (465 if account.smtp_ssl else 587))
    if not host:
        raise MailServiceError("未填写 SMTP 服务器地址")

    proxy = (account.proxy_url or "").strip()
    ctx = ssl.create_default_context()
    if account.smtp_ssl:
        if proxy:
            return _ProxiedSMTP_SSL(host, port, proxy_url=proxy, context=ctx, timeout=20.0)
        return smtplib.SMTP_SSL(host, port, context=ctx, timeout=20.0)

    if proxy:
        conn = _ProxiedSMTP(host, port, proxy_url=proxy, timeout=20.0)
    else:
        conn = smtplib.SMTP(host, port, timeout=20.0)
    conn.ehlo()
    if conn.has_extn("starttls"):
        conn.starttls(context=ctx)
        conn.ehlo()
    return conn


def _maybe_send_netease_id(imap_conn: Any, account: MailAccount) -> None:
    """网易 163 / 126 / yeah 必须在 LOGIN 后发送 RFC 2971 ID 指令，否则 SELECT INBOX 会被拒。"""
    host_low = (account.imap_host or "").lower()
    is_netease = (account.provider or "").startswith("netease") or any(
        d in host_low for d in ("163.com", "126.com", "yeah.net", "netease.com")
    )
    if not is_netease:
        return
    try:
        imap_conn._simple_command(
            "ID",
            '("name" "KoraMail" "version" "2.0" "vendor" "KoraOS" "contact" "support@kora.local")',
        )
    except Exception as e:
        logger.debug("[mail] 发送 IMAP ID 握手被忽略：%s", e)


# ---------- 4. MIME 邮件头与多编码正文解析 ----------


def _decode_bytes(raw: bytes, preferred_charset: str | None = None) -> str:
    candidates: list[str] = []
    if preferred_charset:
        c = preferred_charset.strip().lower()
        if c in ("gb2312", "gbk"):
            c = "gb18030"
        candidates.append(c)
    for fallback in ("utf-8", "gb18030", "big5", "latin-1"):
        if fallback not in candidates:
            candidates.append(fallback)
    for enc in candidates:
        try:
            return raw.decode(enc)
        except (LookupError, UnicodeDecodeError):
            continue
    return raw.decode("utf-8", errors="replace")


def decode_mime_words(header_val: str | None) -> str:
    if not header_val:
        return ""
    parts: list[str] = []
    try:
        for chunk, enc in decode_header(str(header_val)):
            if isinstance(chunk, bytes):
                parts.append(_decode_bytes(chunk, enc))
            else:
                parts.append(str(chunk))
    except Exception:
        return str(header_val).strip()
    return "".join(parts).strip()


def strip_html_to_text(raw_html: str) -> str:
    if not raw_html:
        return ""
    cleaned = re.sub(r"(?is)<(script|style|noscript|head)[^>]*>.*?</\1>", " ", raw_html)
    cleaned = re.sub(r"(?i)<br\s*/?>", "\n", cleaned)
    cleaned = re.sub(r"(?i)</(p|div|li|tr|h[1-6]|blockquote)>", "\n", cleaned)
    cleaned = re.sub(r"(?is)<[^>]+>", " ", cleaned)
    unescaped = html_lib.unescape(cleaned)
    lines = [" ".join(line.split()) for line in unescaped.splitlines()]
    return "\n".join(line for line in lines if line).strip()


def _make_snippet(text: str, max_len: int = 240) -> str:
    collapsed = " ".join((text or "").split())
    return collapsed[:max_len] + ("…" if len(collapsed) > max_len else "")


def parse_raw_rfc822(raw_bytes: bytes) -> dict[str, Any]:
    """将原始 RFC 822 字节流解析为统一结构，兼容 UTF-8 / GB18030 / Base64 / Quoted-Printable。"""
    msg = email.message_from_bytes(raw_bytes)

    subject = decode_mime_words(msg.get("Subject")) or "（无主题）"
    message_id_header = (msg.get("Message-ID") or "").strip()[:300]

    raw_from = msg.get("From") or ""
    from_name_raw, from_addr = parseaddr(raw_from)
    if "@" not in (from_addr or "") or "=?" in (from_addr or ""):
        from_name_raw, from_addr = parseaddr(decode_mime_words(raw_from))
    sender_name = decode_mime_words(from_name_raw) or (from_addr.split("@")[0] if from_addr else "")
    sender_email = decode_mime_words(from_addr).strip().lower()[:240]

    raw_tos = [decode_mime_words(h) for h in (msg.get_all("To", []) + msg.get_all("Cc", []))]
    recip_list: list[str] = []
    for disp, addr in getaddresses(raw_tos):
        d_clean = decode_mime_words(disp)
        a_clean = (addr or "").strip()
        if d_clean and a_clean:
            recip_list.append(f"{d_clean} <{a_clean}>")
        elif a_clean:
            recip_list.append(a_clean)
    recipients = ", ".join(recip_list)

    received_at = datetime.now(timezone.utc)
    raw_date = msg.get("Date")
    if raw_date:
        try:
            dt = parsedate_to_datetime(raw_date)
            if dt.tzinfo is None:
                dt = dt.replace(tzinfo=timezone.utc)
            else:
                dt = dt.astimezone(timezone.utc)
            received_at = dt
        except Exception:
            pass

    text_parts: list[str] = []
    html_parts: list[str] = []
    attachments: list[dict[str, Any]] = []

    parts_iter = msg.walk() if msg.is_multipart() else [msg]
    for part in parts_iter:
        if part.is_multipart():
            continue
        ctype = (part.get_content_type() or "text/plain").lower()
        disp = str(part.get("Content-Disposition") or "").lower()
        raw_filename = part.get_filename()
        filename = decode_mime_words(raw_filename) if raw_filename else ""

        if "attachment" in disp or filename:
            payload_bytes = part.get_payload(decode=True) or b""
            attachments.append(
                {
                    "filename": filename or "attachment.bin",
                    "content_type": ctype,
                    "size_bytes": len(payload_bytes),
                }
            )
            continue

        payload = part.get_payload(decode=True)
        if payload is None:
            raw_str = part.get_payload()
            if isinstance(raw_str, str):
                payload = raw_str.encode("utf-8", errors="replace")
            else:
                continue

        charset = part.get_content_charset()
        decoded = _decode_bytes(payload, charset)
        if ctype == "text/plain":
            text_parts.append(decoded.strip())
        elif ctype == "text/html":
            html_parts.append(decoded.strip())

    body_html = "\n".join(p for p in html_parts if p).strip()
    body_text = "\n\n".join(p for p in text_parts if p).strip()
    if not body_text and body_html:
        body_text = strip_html_to_text(body_html)

    return {
        "subject": subject[:500],
        "message_id_header": message_id_header,
        "sender_name": sender_name[:200],
        "sender_email": sender_email[:240],
        "recipients": recipients,
        "body_text": body_text,
        "body_html": body_html,
        "snippet": _make_snippet(body_text)[:500],
        "has_attachments": bool(attachments),
        "attachments": attachments,
        "received_at": received_at,
    }


# ---------- 5. Google & Microsoft OAuth 2.0 授权与令牌续期 ----------

GOOGLE_AUTH_URL = "https://accounts.google.com/o/oauth2/v2/auth"
GOOGLE_TOKEN_URL = "https://oauth2.googleapis.com/token"
GOOGLE_GMAIL_BASE = "https://gmail.googleapis.com/gmail/v1/users/me"
GOOGLE_SCOPES = (
    "https://www.googleapis.com/auth/gmail.modify "
    "https://www.googleapis.com/auth/gmail.send "
    "https://www.googleapis.com/auth/userinfo.email"
)

MICROSOFT_GRAPH_BASE = "https://graph.microsoft.com/v1.0"
MICROSOFT_SCOPES = (
    "offline_access "
    "https://graph.microsoft.com/Mail.ReadWrite "
    "https://graph.microsoft.com/Mail.Send "
    "https://graph.microsoft.com/User.Read"
)


def _ms_Urls(tenant_id: str) -> tuple[str, str]:
    tenant = (tenant_id or "common").strip() or "common"
    base = f"https://login.microsoftonline.com/{tenant}/oauth2/v2.0"
    return f"{base}/authorize", f"{base}/token"


def build_oauth_authorize_url(account: MailAccount, redirect_uri: str) -> str:
    """生成带签名 state 的 Google 或 Microsoft OAuth 2.0 网页授权跳转地址。"""
    client_id = (account.oauth_client_id or "").strip()
    if not client_id:
        raise MailServiceError("请先为该账号配置 OAuth Client ID")

    now = datetime.now(timezone.utc)
    state_payload = {
        "purpose": "mail_oauth",
        "account_id": account.id,
        "auth_type": account.auth_type,
        "redirect_uri": redirect_uri,
        "iat": now,
        "exp": now + timedelta(minutes=20),
    }
    state_token = jwt.encode(state_payload, settings.jwt_secret, algorithm=settings.jwt_algorithm)

    if account.auth_type == "oauth_google":
        params = {
            "client_id": client_id,
            "redirect_uri": redirect_uri,
            "response_type": "code",
            "scope": GOOGLE_SCOPES,
            "access_type": "offline",
            "prompt": "consent",
            "login_hint": account.email_address,
            "state": state_token,
        }
        return f"{GOOGLE_AUTH_URL}?{urlencode(params)}"

    if account.auth_type == "oauth_microsoft":
        auth_url, _ = _ms_Urls(account.oauth_tenant_id)
        params = {
            "client_id": client_id,
            "redirect_uri": redirect_uri,
            "response_type": "code",
            "response_mode": "query",
            "scope": MICROSOFT_SCOPES,
            "login_hint": account.email_address,
            "state": state_token,
        }
        return f"{auth_url}?{urlencode(params)}"

    raise MailServiceError(f"当前认证模式不支持 OAuth 2.0：{account.auth_type}")


async def exchange_oauth_code(db: AsyncSession, code: str, state_token: str) -> MailAccount:
    """验证 OAuth 回调 state 并用 code 换取 access_token + refresh_token 加密入库。"""
    try:
        payload = jwt.decode(state_token, settings.jwt_secret, algorithms=[settings.jwt_algorithm])
    except jwt.InvalidTokenError as e:
        raise MailServiceError(f"OAuth state 校验失败或已过期：{e}") from e

    if payload.get("purpose") != "mail_oauth":
        raise MailServiceError("非法的 OAuth state 用途")

    account_id = int(payload.get("account_id") or 0)
    redirect_uri = str(payload.get("redirect_uri") or "")
    account = await db.get(MailAccount, account_id)
    if not account:
        raise MailServiceError("关联的邮箱账号不存在")

    client_secret = decrypt_secret(account.encrypted_client_secret)
    if account.auth_type == "oauth_google":
        token_url = GOOGLE_TOKEN_URL
    elif account.auth_type == "oauth_microsoft":
        _, token_url = _ms_Urls(account.oauth_tenant_id)
    else:
        raise MailServiceError(f"账号认证类型不匹配：{account.auth_type}")

    form: dict[str, str] = {
        "client_id": account.oauth_client_id,
        "code": code,
        "grant_type": "authorization_code",
        "redirect_uri": redirect_uri,
    }
    if client_secret:
        form["client_secret"] = client_secret

    proxy = (account.proxy_url or "").strip() or None
    async with httpx.AsyncClient(proxy=proxy, timeout=25.0) as client:
        resp = await client.post(token_url, data=form)
        if resp.status_code >= 400:
            raise MailServiceError(f"OAuth 换取令牌失败（HTTP {resp.status_code}）：{resp.text[:300]}")
        token_data = resp.json()

    access_token = str(token_data.get("access_token") or "")
    refresh_token = str(token_data.get("refresh_token") or "")
    expires_in = int(token_data.get("expires_in") or 3600)
    if not access_token:
        raise MailServiceError("OAuth 服务商未返回有效的 access_token")

    account.encrypted_access_token = encrypt_secret(access_token)
    if refresh_token:
        account.encrypted_refresh_token = encrypt_secret(refresh_token)
    account.token_expires_at = datetime.now(timezone.utc) + timedelta(seconds=expires_in)
    account.last_error = ""
    await db.commit()
    await db.refresh(account)
    return account


async def ensure_valid_access_token(db: AsyncSession, account: MailAccount) -> str:
    """获取有效的 OAuth access_token；若即将过期则自动使用 refresh_token 刷新。"""
    now = datetime.now(timezone.utc)
    access_token = decrypt_secret(account.encrypted_access_token)
    expires_at = account.token_expires_at
    if expires_at is not None and expires_at.tzinfo is None:
        expires_at = expires_at.replace(tzinfo=timezone.utc)

    if access_token and expires_at and expires_at > now + timedelta(seconds=90):
        return access_token

    refresh_token = decrypt_secret(account.encrypted_refresh_token)
    if not refresh_token:
        if access_token:
            return access_token
        raise MailServiceError("该账号尚未完成 OAuth 网页授权，请点击「前往授权」完成绑定")

    if account.auth_type == "oauth_google":
        token_url = GOOGLE_TOKEN_URL
    elif account.auth_type == "oauth_microsoft":
        _, token_url = _ms_Urls(account.oauth_tenant_id)
    else:
        raise MailServiceError(f"非 OAuth 账号类型：{account.auth_type}")

    client_secret = decrypt_secret(account.encrypted_client_secret)
    form: dict[str, str] = {
        "client_id": account.oauth_client_id,
        "refresh_token": refresh_token,
        "grant_type": "refresh_token",
    }
    if client_secret:
        form["client_secret"] = client_secret

    proxy = (account.proxy_url or "").strip() or None
    async with httpx.AsyncClient(proxy=proxy, timeout=25.0) as client:
        resp = await client.post(token_url, data=form)
        if resp.status_code >= 400:
            raise MailServiceError(f"OAuth 令牌自动续期失败（HTTP {resp.status_code}）：{resp.text[:260]}")
        data = resp.json()

    new_access = str(data.get("access_token") or "")
    if not new_access:
        raise MailServiceError("OAuth 刷新响应缺少 access_token")

    account.encrypted_access_token = encrypt_secret(new_access)
    if data.get("refresh_token"):
        account.encrypted_refresh_token = encrypt_secret(str(data["refresh_token"]))
    account.token_expires_at = now + timedelta(seconds=int(data.get("expires_in") or 3600))
    await db.commit()
    return new_access


# ---------- 6. 账号连通性测试 ----------


def _test_imap_smtp_blocking(account: MailAccount) -> dict[str, Any]:
    login_user = (account.username or account.email_address).strip()
    secret = decrypt_secret(account.encrypted_password)
    if not secret:
        raise MailServiceError("未填写邮箱密码或授权码")

    # 1) 验证 IMAP 登录与 INBOX 选择
    imap_conn = _open_imap_client(account)
    try:
        imap_conn.login(login_user, secret)
        _maybe_send_netease_id(imap_conn, account)
        typ, data = imap_conn.select("INBOX", readonly=True)
        if typ != "OK":
            raise MailServiceError(f"IMAP 无法打开收件箱（{data}）")
        inbox_total = int((data[0] or b"0").decode("ascii", errors="ignore") or 0)
    finally:
        try:
            imap_conn.logout()
        except Exception:
            pass

    # 2) 验证 SMTP 登录（若填写了 smtp_host）
    smtp_ok = False
    if (account.smtp_host or "").strip():
        smtp_conn = _open_smtp_client(account)
        try:
            smtp_conn.login(login_user, secret)
            smtp_ok = True
        finally:
            try:
                smtp_conn.quit()
            except Exception:
                pass

    return {
        "ok": True,
        "protocol": "IMAP/SMTP",
        "inbox_total": inbox_total,
        "smtp_verified": smtp_ok,
        "message": f"IMAP/SMTP 连通正常（收件箱共 {inbox_total} 封邮件）",
    }


async def test_account_connection(db: AsyncSession, account: MailAccount) -> dict[str, Any]:
    """测试邮箱账号连通性（自动区分 IMAP/SMTP 密码模式、Google Gmail API、Microsoft Graph API）。"""
    try:
        if account.auth_type == "password":
            res = await asyncio.to_thread(_test_imap_smtp_blocking, account)
        elif account.auth_type == "oauth_google":
            token = await ensure_valid_access_token(db, account)
            proxy = (account.proxy_url or "").strip() or None
            async with httpx.AsyncClient(proxy=proxy, timeout=20.0) as client:
                resp = await client.get(
                    f"{GOOGLE_GMAIL_BASE}/profile",
                    headers={"Authorization": f"Bearer {token}"},
                )
                if resp.status_code >= 400:
                    raise MailServiceError(f"Gmail API 连通失败（HTTP {resp.status_code}）：{resp.text[:240]}")
                prof = resp.json()
            total = int(prof.get("messagesTotal") or 0)
            res = {
                "ok": True,
                "protocol": "Gmail OAuth 2.0 API",
                "inbox_total": total,
                "smtp_verified": True,
                "message": f"Google Gmail API 连通正常（账号 {prof.get('emailAddress', account.email_address)}，累计 {total} 封）",
            }
        elif account.auth_type == "oauth_microsoft":
            token = await ensure_valid_access_token(db, account)
            proxy = (account.proxy_url or "").strip() or None
            async with httpx.AsyncClient(proxy=proxy, timeout=20.0) as client:
                resp = await client.get(
                    f"{MICROSOFT_GRAPH_BASE}/me/mailFolders/inbox",
                    headers={"Authorization": f"Bearer {token}"},
                )
                if resp.status_code >= 400:
                    raise MailServiceError(f"Microsoft Graph 连通失败（HTTP {resp.status_code}）：{resp.text[:240]}")
                folder = resp.json()
            total = int(folder.get("totalItemCount") or 0)
            res = {
                "ok": True,
                "protocol": "Microsoft Graph OAuth 2.0",
                "inbox_total": total,
                "smtp_verified": True,
                "message": f"Microsoft Graph 连通正常（收件箱共 {total} 封，未读 {folder.get('unreadItemCount', 0)} 封）",
            }
        else:
            raise MailServiceError(f"未知的认证方式：{account.auth_type}")

        account.last_error = ""
        await db.commit()
        return res
    except Exception as e:
        err_msg = str(e) if isinstance(e, MailServiceError) else f"连接异常：{e}"
        account.last_error = err_msg[:500]
        await db.commit()
        raise MailServiceError(err_msg) from e


# ---------- 7. 收件箱同步（IMAP / Gmail API / Microsoft Graph） ----------


def _fetch_imap_messages_blocking(
    account: MailAccount, existing_uids: set[str], limit: int = 25
) -> list[dict[str, Any]]:
    login_user = (account.username or account.email_address).strip()
    secret = decrypt_secret(account.encrypted_password)
    if not secret:
        raise MailServiceError("账号未配置密码或授权码")

    imap_conn = _open_imap_client(account)
    fetched: list[dict[str, Any]] = []
    try:
        imap_conn.login(login_user, secret)
        _maybe_send_netease_id(imap_conn, account)
        typ, _ = imap_conn.select("INBOX", readonly=True)
        if typ != "OK":
            raise MailServiceError("IMAP 无法选择 INBOX 收件箱")

        typ, search_data = imap_conn.uid("SEARCH", None, "ALL")
        if typ != "OK" or not search_data or not search_data[0]:
            return []

        all_uids = [u.decode("ascii", errors="ignore") for u in search_data[0].split() if u]
        recent_uids = list(reversed(all_uids[-limit:]))

        for uid in recent_uids:
            if uid in existing_uids:
                continue
            typ_f, msg_data = imap_conn.uid("FETCH", uid, "(FLAGS BODY.PEEK[])")
            if typ_f != "OK" or not msg_data:
                continue

            raw_bytes = b""
            flags_meta = b""
            for item in msg_data:
                if isinstance(item, tuple) and len(item) >= 2:
                    flags_meta += item[0] or b""
                    raw_bytes = item[1] or b""
                    break
            if not raw_bytes:
                continue

            parsed = parse_raw_rfc822(raw_bytes)
            flags_upper = flags_meta.upper()
            parsed["remote_uid"] = uid
            parsed["is_read"] = b"\\SEEN" in flags_upper
            parsed["is_starred"] = b"\\FLAGGED" in flags_upper
            fetched.append(parsed)
    finally:
        try:
            imap_conn.logout()
        except Exception:
            pass
    return fetched


async def _fetch_gmail_oauth_messages(
    db: AsyncSession, account: MailAccount, existing_uids: set[str], limit: int = 25
) -> list[dict[str, Any]]:
    token = await ensure_valid_access_token(db, account)
    proxy = (account.proxy_url or "").strip() or None
    headers = {"Authorization": f"Bearer {token}"}
    fetched: list[dict[str, Any]] = []

    async with httpx.AsyncClient(proxy=proxy, timeout=25.0) as client:
        list_resp = await client.get(
            f"{GOOGLE_GMAIL_BASE}/messages",
            params={"labelIds": "INBOX", "maxResults": limit},
            headers=headers,
        )
        if list_resp.status_code >= 400:
            raise MailServiceError(f"Gmail 列表拉取失败（HTTP {list_resp.status_code}）：{list_resp.text[:240]}")
        msg_refs = list_resp.json().get("messages") or []

        for ref in msg_refs:
            remote_id = str(ref.get("id") or "")
            if not remote_id or remote_id in existing_uids:
                continue
            detail_resp = await client.get(
                f"{GOOGLE_GMAIL_BASE}/messages/{remote_id}",
                params={"format": "raw"},
                headers=headers,
            )
            if detail_resp.status_code >= 400:
                continue
            detail = detail_resp.json()
            raw_b64 = detail.get("raw") or ""
            if not raw_b64:
                continue
            # Gmail base64url 补齐 padding
            pad = "=" * (-len(raw_b64) % 4)
            raw_bytes = base64.urlsafe_b64decode(raw_b64 + pad)
            parsed = parse_raw_rfc822(raw_bytes)
            labels = set(detail.get("labelIds") or [])
            parsed["remote_uid"] = remote_id
            parsed["is_read"] = "UNREAD" not in labels
            parsed["is_starred"] = "STARRED" in labels
            if detail.get("snippet") and not parsed.get("snippet"):
                parsed["snippet"] = html_lib.unescape(str(detail["snippet"]))[:500]
            fetched.append(parsed)

    return fetched


async def _fetch_microsoft_oauth_messages(
    db: AsyncSession, account: MailAccount, existing_uids: set[str], limit: int = 25
) -> list[dict[str, Any]]:
    token = await ensure_valid_access_token(db, account)
    proxy = (account.proxy_url or "").strip() or None
    headers = {"Authorization": f"Bearer {token}"}
    fetched: list[dict[str, Any]] = []

    async with httpx.AsyncClient(proxy=proxy, timeout=25.0) as client:
        resp = await client.get(
            f"{MICROSOFT_GRAPH_BASE}/me/mailFolders/inbox/messages",
            params={
                "$top": limit,
                "$orderby": "receivedDateTime desc",
                "$select": (
                    "id,internetMessageId,subject,bodyPreview,body,from,toRecipients,"
                    "ccRecipients,isRead,flag,hasAttachments,receivedDateTime"
                ),
            },
            headers=headers,
        )
        if resp.status_code >= 400:
            raise MailServiceError(f"Microsoft Graph 拉取邮件失败（HTTP {resp.status_code}）：{resp.text[:240]}")
        items = resp.json().get("value") or []

    for item in items:
        remote_id = str(item.get("id") or "")
        if not remote_id or remote_id in existing_uids:
            continue

        from_obj = (item.get("from") or {}).get("emailAddress") or {}
        sender_name = str(from_obj.get("name") or "")[:200]
        sender_email = str(from_obj.get("address") or "").lower()[:240]

        recips: list[str] = []
        for r in (item.get("toRecipients") or []) + (item.get("ccRecipients") or []):
            ea = (r or {}).get("emailAddress") or {}
            nm = str(ea.get("name") or "").strip()
            ad = str(ea.get("address") or "").strip()
            if nm and ad:
                recips.append(f"{nm} <{ad}>")
            elif ad:
                recips.append(ad)

        body_obj = item.get("body") or {}
        content_type = str(body_obj.get("contentType") or "text").lower()
        content = str(body_obj.get("content") or "")
        if content_type == "html":
            body_html = content
            body_text = strip_html_to_text(content)
        else:
            body_html = ""
            body_text = content.strip()

        preview = str(item.get("bodyPreview") or "").strip()
        snippet = (preview or _make_snippet(body_text))[:500]

        received_at = datetime.now(timezone.utc)
        raw_dt = item.get("receivedDateTime")
        if isinstance(raw_dt, str) and raw_dt:
            try:
                received_at = datetime.fromisoformat(raw_dt.replace("Z", "+00:00"))
            except ValueError:
                pass

        flag_status = str((item.get("flag") or {}).get("flagStatus") or "").lower()
        fetched.append(
            {
                "remote_uid": remote_id,
                "message_id_header": str(item.get("internetMessageId") or "")[:300],
                "subject": (str(item.get("subject") or "").strip() or "（无主题）")[:500],
                "sender_name": sender_name or (sender_email.split("@")[0] if sender_email else ""),
                "sender_email": sender_email,
                "recipients": ", ".join(recips),
                "snippet": snippet,
                "body_text": body_text,
                "body_html": body_html,
                "is_read": bool(item.get("isRead")),
                "is_starred": flag_status == "flagged",
                "has_attachments": bool(item.get("hasAttachments")),
                "attachments": [],
                "received_at": received_at,
            }
        )
    return fetched


async def sync_account_messages(
    db: AsyncSession, account: MailAccount, limit: int = 25
) -> dict[str, Any]:
    """同步单个邮箱账号的最新收件箱邮件，幂等去重落库。"""
    limit = max(1, min(int(limit), 100))
    existing_rows = (
        await db.scalars(
            select(MailMessage.remote_uid).where(
                MailMessage.account_id == account.id,
                MailMessage.folder == "INBOX",
            )
        )
    ).all()
    existing_uids = set(existing_rows)

    try:
        if account.auth_type == "password":
            items = await asyncio.to_thread(_fetch_imap_messages_blocking, account, existing_uids, limit)
        elif account.auth_type == "oauth_google":
            items = await _fetch_gmail_oauth_messages(db, account, existing_uids, limit)
        elif account.auth_type == "oauth_microsoft":
            items = await _fetch_microsoft_oauth_messages(db, account, existing_uids, limit)
        else:
            raise MailServiceError(f"不支持的账号认证方式：{account.auth_type}")

        inserted = 0
        for item in items:
            uid = str(item["remote_uid"])
            if uid in existing_uids:
                continue
            existing_uids.add(uid)
            row = MailMessage(
                account_id=account.id,
                remote_uid=uid,
                message_id_header=item.get("message_id_header", ""),
                folder="INBOX",
                subject=item.get("subject", "（无主题）"),
                sender_name=item.get("sender_name", ""),
                sender_email=item.get("sender_email", ""),
                recipients=item.get("recipients", ""),
                snippet=item.get("snippet", ""),
                body_text=item.get("body_text", ""),
                body_html=item.get("body_html", ""),
                is_read=bool(item.get("is_read", False)),
                is_starred=bool(item.get("is_starred", False)),
                has_attachments=bool(item.get("has_attachments", False)),
                attachments_json=json.dumps(item.get("attachments") or [], ensure_ascii=False),
                received_at=item.get("received_at") or datetime.now(timezone.utc),
            )
            db.add(row)
            inserted += 1

        account.last_synced_at = datetime.now(timezone.utc)
        account.last_error = ""
        await db.commit()
        return {
            "account_id": account.id,
            "email_address": account.email_address,
            "fetched": inserted,
            "ok": True,
            "error": "",
        }
    except Exception as e:
        err_msg = str(e) if isinstance(e, MailServiceError) else f"同步失败：{e}"
        account.last_error = err_msg[:500]
        await db.commit()
        return {
            "account_id": account.id,
            "email_address": account.email_address,
            "fetched": 0,
            "ok": False,
            "error": err_msg,
        }


# ---------- 8. 统一发信与回复（SMTP / Gmail API / Microsoft Graph） ----------


def _build_outbound_mime(
    account: MailAccount,
    to_addrs: list[str],
    cc_addrs: list[str],
    subject: str,
    body_text: str,
    reply_to_msg: MailMessage | None = None,
) -> tuple[EmailMessage, str]:
    msg = EmailMessage()
    sender_display = (account.display_name or "").strip()
    msg["From"] = (
        formataddr((sender_display, account.email_address))
        if sender_display
        else account.email_address
    )
    msg["To"] = ", ".join(to_addrs)
    if cc_addrs:
        msg["Cc"] = ", ".join(cc_addrs)
    msg["Subject"] = subject
    msg["Date"] = formatdate(localtime=True)

    domain = account.email_address.split("@")[-1] if "@" in account.email_address else "kora.local"
    msg_id = make_msgid(domain=domain)
    msg["Message-ID"] = msg_id

    if reply_to_msg and reply_to_msg.message_id_header:
        msg["In-Reply-To"] = reply_to_msg.message_id_header
        msg["References"] = reply_to_msg.message_id_header

    msg.set_content(body_text, subtype="plain", charset="utf-8")
    return msg, msg_id


def _send_smtp_blocking(account: MailAccount, mime_msg: EmailMessage, recipients: list[str]) -> None:
    login_user = (account.username or account.email_address).strip()
    secret = decrypt_secret(account.encrypted_password)
    if not secret:
        raise MailServiceError("账号未配置 SMTP 授权码或密码")

    smtp_conn = _open_smtp_client(account)
    try:
        smtp_conn.login(login_user, secret)
        smtp_conn.send_message(mime_msg, from_addr=account.email_address, to_addrs=recipients)
    finally:
        try:
            smtp_conn.quit()
        except Exception:
            pass


async def send_account_email(
    db: AsyncSession,
    account: MailAccount,
    to_addrs: list[str],
    subject: str,
    body_text: str,
    *,
    cc_addrs: list[str] | None = None,
    reply_to_msg: MailMessage | None = None,
) -> MailMessage:
    """使用指定邮箱账号发送新邮件或回复，并在本地 SENT 文件夹落库记录。"""
    clean_to = [a.strip() for a in to_addrs if a and a.strip()]
    clean_cc = [a.strip() for a in (cc_addrs or []) if a and a.strip()]
    if not clean_to:
        raise MailServiceError("请至少填写一个收件人邮箱地址")

    clean_subject = (subject or "").strip() or "（无主题）"
    mime_msg, generated_msgid = _build_outbound_mime(
        account, clean_to, clean_cc, clean_subject, body_text, reply_to_msg=reply_to_msg
    )
    all_rcpts = clean_to + clean_cc

    if account.auth_type == "password":
        await asyncio.to_thread(_send_smtp_blocking, account, mime_msg, all_rcpts)
    elif account.auth_type == "oauth_google":
        token = await ensure_valid_access_token(db, account)
        raw_b64 = base64.urlsafe_b64encode(mime_msg.as_bytes()).decode("ascii")
        proxy = (account.proxy_url or "").strip() or None
        async with httpx.AsyncClient(proxy=proxy, timeout=25.0) as client:
            resp = await client.post(
                f"{GOOGLE_GMAIL_BASE}/messages/send",
                headers={"Authorization": f"Bearer {token}"},
                json={"raw": raw_b64},
            )
            if resp.status_code >= 400:
                raise MailServiceError(f"Gmail API 发信失败（HTTP {resp.status_code}）：{resp.text[:260]}")
    elif account.auth_type == "oauth_microsoft":
        token = await ensure_valid_access_token(db, account)
        proxy = (account.proxy_url or "").strip() or None
        graph_payload: dict[str, Any] = {
            "message": {
                "subject": clean_subject,
                "body": {"contentType": "Text", "content": body_text},
                "toRecipients": [{"emailAddress": {"address": addr}} for addr in clean_to],
                "ccRecipients": [{"emailAddress": {"address": addr}} for addr in clean_cc],
            },
            "saveToSentItems": True,
        }
        if reply_to_msg and reply_to_msg.message_id_header:
            graph_payload["message"]["internetMessageHeaders"] = [
                {"name": "In-Reply-To", "value": reply_to_msg.message_id_header},
                {"name": "References", "value": reply_to_msg.message_id_header},
            ]
        async with httpx.AsyncClient(proxy=proxy, timeout=25.0) as client:
            resp = await client.post(
                f"{MICROSOFT_GRAPH_BASE}/me/sendMail",
                headers={"Authorization": f"Bearer {token}"},
                json=graph_payload,
            )
            if resp.status_code >= 400:
                raise MailServiceError(f"Microsoft Graph 发信失败（HTTP {resp.status_code}）：{resp.text[:260]}")
    else:
        raise MailServiceError(f"未知的账号认证类型：{account.auth_type}")

    sent_row = MailMessage(
        account_id=account.id,
        remote_uid=f"sent-{uuid.uuid4().hex[:16]}",
        message_id_header=generated_msgid[:300],
        folder="SENT",
        subject=clean_subject[:500],
        sender_name=(account.display_name or account.email_address.split("@")[0])[:200],
        sender_email=account.email_address[:240],
        recipients=", ".join(all_rcpts),
        snippet=_make_snippet(body_text)[:500],
        body_text=body_text,
        body_html="",
        is_read=True,
        is_starred=False,
        has_attachments=False,
        attachments_json="[]",
        received_at=datetime.now(timezone.utc),
    )
    db.add(sent_row)
    await db.commit()
    await db.refresh(sent_row)
    return sent_row
