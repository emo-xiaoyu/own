import os

# 必须在导入 app 之前设置：测试统一使用内存 SQLite
os.environ["DATABASE_URL"] = "sqlite+aiosqlite://"
os.environ["ADMIN_USERNAME"] = "admin"
os.environ["ADMIN_PASSWORD"] = "test-pass-123"
os.environ["JWT_SECRET"] = "test-secret-that-is-long-enough-32bytes"

import pytest
from httpx import ASGITransport, AsyncClient
from sqlalchemy import StaticPool
from sqlalchemy.ext.asyncio import async_sessionmaker, create_async_engine

from app.core.security import hash_password
from app.db.base import Base
from app.db.session import get_db
from app.main import app
from app.models.user import User
from app.api.auth import reset_login_rate_limit
from app.services import runtime_config


@pytest.fixture(autouse=True)
def reset_runtime_config():
    """每个测试前还原运行时 AI 配置与登录限流状态，避免测试相互污染。"""
    runtime_config.reset_to_env()
    reset_login_rate_limit()
    yield


@pytest.fixture
async def db_engine():
    engine = create_async_engine(
        "sqlite+aiosqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
    yield engine
    await engine.dispose()


@pytest.fixture
def session_factory(db_engine):
    return async_sessionmaker(db_engine, expire_on_commit=False)


@pytest.fixture
async def client(session_factory):
    async def override_get_db():
        async with session_factory() as session:
            yield session

    app.dependency_overrides[get_db] = override_get_db
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as c:
        yield c
    app.dependency_overrides.clear()


@pytest.fixture
async def seeded_user(session_factory):
    async with session_factory() as db:
        db.add(User(username="admin", password_hash=hash_password("test-pass-123")))
        await db.commit()


@pytest.fixture
async def auth_headers(client, seeded_user):
    resp = await client.post(
        "/api/auth/login", json={"username": "admin", "password": "test-pass-123"}
    )
    assert resp.status_code == 200
    token = resp.json()["access_token"]
    return {"Authorization": f"Bearer {token}"}
