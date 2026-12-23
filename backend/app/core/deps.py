import hashlib
from datetime import datetime, timezone

from fastapi import Depends, Header, HTTPException, Query, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.security import decode_access_token
from app.db.session import get_db
from app.models.automation import ApiToken
from app.models.user import User

bearer_scheme = HTTPBearer(auto_error=False)
PAT_PREFIX = "kora_pat_"


def hash_api_token(raw_token: str) -> str:
    return hashlib.sha256(raw_token.encode("utf-8")).hexdigest()


async def _resolve_pat_user(raw_token: str, db: AsyncSession) -> User | None:
    token_hash = hash_api_token(raw_token)
    row = await db.scalar(
        select(ApiToken).where(ApiToken.token_hash == token_hash, ApiToken.revoked.is_(False))
    )
    if row is None:
        return None
    user = await db.get(User, row.user_id)
    if user is None:
        return None
    row.last_used_at = datetime.now(timezone.utc)
    await db.commit()
    return user


async def _resolve_raw_token(raw: str, db: AsyncSession) -> User | None:
    token = (raw or "").strip()
    if not token:
        return None
    if token.startswith(PAT_PREFIX):
        return await _resolve_pat_user(token, db)
    username = decode_access_token(token)
    if username is None:
        return None
    return await db.scalar(select(User).where(User.username == username))


async def get_current_user(
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
    x_api_key: str | None = Header(default=None, alias="X-API-Key"),
    db: AsyncSession = Depends(get_db),
) -> User:
    raw_pat = None
    if x_api_key and x_api_key.strip().startswith(PAT_PREFIX):
        raw_pat = x_api_key.strip()
    elif credentials and credentials.credentials.startswith(PAT_PREFIX):
        raw_pat = credentials.credentials.strip()

    if raw_pat is not None:
        user = await _resolve_pat_user(raw_pat, db)
        if user is None:
            raise HTTPException(status.HTTP_401_UNAUTHORIZED, "API Token 无效或已吊销")
        return user

    if credentials is None:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "未登录")
    username = decode_access_token(credentials.credentials)
    if username is None:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "登录已过期")
    user = await db.scalar(select(User).where(User.username == username))
    if user is None:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "用户不存在")
    return user


async def get_current_user_media(
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
    x_api_key: str | None = Header(default=None, alias="X-API-Key"),
    token: str | None = Query(default=None),
    db: AsyncSession = Depends(get_db),
) -> User:
    """媒体与文件下载专用鉴权：支持 Bearer/X-API-Key，或浏览器 <img>/<video>/<a> 传入的 ?token=。"""
    candidate = (
        (x_api_key.strip() if x_api_key else "")
        or (credentials.credentials.strip() if credentials else "")
        or (token.strip() if token else "")
    )
    if not candidate:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "未授权访问私有文件")
    user = await _resolve_raw_token(candidate, db)
    if user is None:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "登录已过期或凭证无效")
    return user


async def get_current_user_optional(
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
    x_api_key: str | None = Header(default=None, alias="X-API-Key"),
    db: AsyncSession = Depends(get_db),
) -> User | None:
    if x_api_key and x_api_key.strip().startswith(PAT_PREFIX):
        return await _resolve_pat_user(x_api_key.strip(), db)
    if credentials is None:
        return None
    if credentials.credentials.startswith(PAT_PREFIX):
        return await _resolve_pat_user(credentials.credentials.strip(), db)
    username = decode_access_token(credentials.credentials)
    if username is None:
        return None
    return await db.scalar(select(User).where(User.username == username))
