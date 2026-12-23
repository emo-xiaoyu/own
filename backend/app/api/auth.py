import time
from collections import defaultdict

from fastapi import APIRouter, Depends, HTTPException, Request, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.deps import get_current_user
from app.core.security import create_access_token, verify_password
from app.db.session import get_db
from app.models.user import User
from app.schemas.auth import LoginIn, TokenOut, UserOut

router = APIRouter(prefix="/auth", tags=["auth"])

# 轻量登录防爆破限流：单窗口 5 分钟内最多连续失败 8 次
LOGIN_WINDOW_SEC = 300
LOGIN_MAX_ATTEMPTS = 8
_failed_attempts: dict[str, list[float]] = defaultdict(list)


def reset_login_rate_limit() -> None:
    """清空内存限流记录（供单元测试隔离调用）。"""
    _failed_attempts.clear()


def _client_key(request: Request, username: str) -> str:
    forwarded = request.headers.get("x-forwarded-for", "").split(",")[0].strip()
    ip = forwarded or (request.client.host if request.client else "unknown")
    return f"{ip}:{(username or '').strip().lower()}"


def _check_rate_limit(key: str) -> None:
    now = time.monotonic()
    recent = [ts for ts in _failed_attempts.get(key, []) if now - ts < LOGIN_WINDOW_SEC]
    _failed_attempts[key] = recent
    if len(recent) >= LOGIN_MAX_ATTEMPTS:
        wait_sec = max(1, int(LOGIN_WINDOW_SEC - (now - recent[0])))
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail=f"登录失败次数过多，请 {wait_sec} 秒后再试",
        )


def _record_failure(key: str) -> None:
    now = time.monotonic()
    recent = [ts for ts in _failed_attempts.get(key, []) if now - ts < LOGIN_WINDOW_SEC]
    recent.append(now)
    _failed_attempts[key] = recent


@router.post("/login", response_model=TokenOut)
async def login(body: LoginIn, request: Request, db: AsyncSession = Depends(get_db)):
    key = _client_key(request, body.username)
    _check_rate_limit(key)

    user = await db.scalar(select(User).where(User.username == body.username))
    if user is None or not verify_password(body.password, user.password_hash):
        _record_failure(key)
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "用户名或密码错误")

    _failed_attempts.pop(key, None)
    return TokenOut(access_token=create_access_token(user.username))


@router.get("/me", response_model=UserOut)
async def me(user: User = Depends(get_current_user)):
    return user
