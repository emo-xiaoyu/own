import logging
from contextlib import asynccontextmanager

from fastapi import Depends, FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api import (
    ai_settings,
    auth,
    automation,
    blindbox,
    chat,
    coding,
    digests,
    garden,
    knowledge,
    learning,
    mail,
    media,
    notes,
    posts,
    profile,
    projects,
    quotes,
    todos,
    vault,
    workbench,
)
from app.core.config import settings
from app.core.deps import get_current_user
from app.db.session import SessionLocal
from app.schemas.chat import AIStatusOut
from app.seed import seed
from app.services import runtime_config, scheduler_service

logger = logging.getLogger("uvicorn.error")


@asynccontextmanager
async def lifespan(app: FastAPI):
    try:
        await seed()
    except Exception as e:  # 数据库未就绪不阻塞启动（容器里迁移先于应用执行）
        logger.warning("[seed] 跳过初始账号创建：%s", e)
    try:
        async with SessionLocal() as db:
            await runtime_config.load(db)  # 设置页保存的配置优先于 .env
    except Exception as e:
        logger.warning("[ai-config] 加载运行时配置失败，先用 .env 兜底：%s", e)
    scheduler_service.start_scheduler()
    try:
        yield
    finally:
        await scheduler_service.stop_scheduler()


app = FastAPI(title=settings.app_name, lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

for router in (
    auth.router,
    profile.router,
    posts.router,
    notes.router,
    todos.router,
    chat.router,
    garden.router,
    knowledge.router,
    ai_settings.router,
    quotes.router,
    blindbox.router,
    projects.router,
    digests.router,
    learning.router,
    media.router,
    coding.router,
    workbench.router,
    automation.router,
    vault.router,
    mail.router,
):
    app.include_router(router, prefix="/api")


@app.get("/api/health")
async def health():
    return {"status": "ok"}


@app.get("/api/ai/status", response_model=AIStatusOut)
async def ai_status(_user=Depends(get_current_user)):
    chat = runtime_config.chat()
    return AIStatusOut(
        configured=runtime_config.chat_configured(),
        model=chat.model,
        base_url=chat.base_url,
        embedding_configured=runtime_config.embedding_configured(),
        embedding_model=runtime_config.embedding().model,
    )
