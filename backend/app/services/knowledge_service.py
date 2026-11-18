"""知识库服务：笔记/文章 → 切片 → 向量化 → pgvector 检索（LangChain 实现）。

对外入口都做了守卫：embedding 未配置或测试环境（SQLite）时优雅跳过，
绝不让索引失败阻断笔记/文章的增删改。
"""

import asyncio
import logging

from langchain_core.documents import Document
from langchain_openai import OpenAIEmbeddings
from langchain_postgres import PGVector
from langchain_text_splitters import (
    MarkdownHeaderTextSplitter,
    RecursiveCharacterTextSplitter,
)
from sqlalchemy import delete, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import settings
from app.services import runtime_config

logger = logging.getLogger("uvicorn.error")

COLLECTION_NAME = "workbench_knowledge"
CHUNK_SIZE = 800
CHUNK_OVERLAP = 100
SEARCH_K = 5

_store: PGVector | None = None

_MARKDOWN_HEADERS = [("#", "h1"), ("##", "h2"), ("###", "h3")]


# ---------- 可用性守卫 ----------

def embedding_configured() -> bool:
    return runtime_config.embedding_configured()


def _available() -> bool:
    """向量库只在「配了 embedding + PostgreSQL」时可用（测试用 SQLite）。"""
    return runtime_config.embedding_configured() and settings.database_url.startswith("postgresql")


def _sync_conn_string() -> str:
    # PGVector 用 psycopg 同步驱动，应用引擎的 asyncpg DSN 需要剥掉
    return settings.database_url.replace("postgresql+asyncpg://", "postgresql://")


def reset_store() -> None:
    """配置变更后重置向量库单例，下次按新 embedding 配置重建。"""
    global _store
    _store = None


def get_store() -> PGVector:
    global _store
    if _store is None:
        cfg = runtime_config.embedding()
        embeddings = OpenAIEmbeddings(
            api_key=cfg.api_key,
            base_url=cfg.base_url,
            model=cfg.model,
            check_embedding_ctx_length=False,  # bge-m3 等非 OpenAI 模型没有 tiktoken 编码
        )
        _store = PGVector(
            embeddings=embeddings,
            collection_name=COLLECTION_NAME,
            connection=_sync_conn_string(),
        )
    return _store


# ---------- 切片（纯函数，便于测试） ----------

def chunk_content(
    kind: str,
    ref_id: int,
    title: str,
    content_md: str,
    tags: list[str] | None = None,
    summary: str = "",
) -> list[Document]:
    """把一篇内容切成带标题上下文的向量块。

    先按 markdown 标题切，再对超长小节递归切；每块前缀标题/标签，
    检索时模型能凭块本身知道出处。
    """
    text = (content_md or "").strip()
    if summary:
        text = f"{summary.strip()}\n\n{text}"
    if not text:
        text = title  # 空内容只索引标题

    header_splitter = MarkdownHeaderTextSplitter(_MARKDOWN_HEADERS, strip_headers=False)
    recursive = RecursiveCharacterTextSplitter(
        chunk_size=CHUNK_SIZE, chunk_overlap=CHUNK_OVERLAP
    )
    sections = header_splitter.split_text(text)
    parts = recursive.split_documents(sections) if sections else []

    tag_line = f"标签: {', '.join(tags)}\n" if tags else ""
    meta = {"kind": kind, "ref_id": ref_id, "title": title}
    chunks = parts or [Document(page_content="")]
    return [
        Document(
            page_content=f"# {title}\n{tag_line}{p.page_content}",
            metadata=dict(meta),
        )
        for p in chunks
    ]


def should_index_post(post) -> bool:
    """文章只有已发布的才进知识库。"""
    return post.status == "published"


# ---------- 索引 / 删除（供 CRUD 钩子调用） ----------

def _index_sync(docs: list[Document]) -> int:
    store = get_store()
    meta = docs[0].metadata
    _remove_sync(store, meta["kind"], meta["ref_id"])
    store.add_documents(docs)
    return len(docs)


def _remove_sync(store: PGVector, kind: str, ref_id: int) -> None:
    """PGVector 0.0.x 的 delete 不支持 metadata 过滤，用它的表模型手动删。

    EmbeddingStore/CollectionStore 与 _make_sync_session 都是库自身
    delete 实现所用的同一套对象，表结构（langchain_pg_*）是跨集成稳定契约。
    """
    with store._make_sync_session() as session:
        collection = store.CollectionStore.get_by_name(session, COLLECTION_NAME)
        if collection is None:
            return
        session.execute(
            delete(store.EmbeddingStore).where(
                store.EmbeddingStore.collection_id == collection.uuid,
                store.EmbeddingStore.cmetadata["kind"].as_string() == kind,
                store.EmbeddingStore.cmetadata["ref_id"].as_string() == str(ref_id),
            )
        )
        session.commit()


async def index_note_safe(note) -> None:
    """笔记保存后重建索引；任何失败只记日志，不影响业务。"""
    if not _available():
        return
    try:
        docs = chunk_content("note", note.id, note.title, note.content_md, note.tags)
        await asyncio.to_thread(_index_sync, docs)
    except Exception as e:  # noqa: BLE001 —— 索引失败不该阻断笔记保存
        logger.warning("[knowledge] 索引笔记 %s 失败：%s", note.id, e)


async def index_post_safe(post) -> None:
    """文章保存后重建索引；转草稿视为移出知识库。"""
    if not _available():
        return
    if not should_index_post(post):
        await remove_post_safe(post)
        return
    try:
        docs = chunk_content(
            "post", post.id, post.title, post.content_md, post.tags, summary=post.summary or ""
        )
        await asyncio.to_thread(_index_sync, docs)
    except Exception as e:  # noqa: BLE001
        logger.warning("[knowledge] 索引文章 %s 失败：%s", post.id, e)


async def remove_note_safe(note_id: int) -> None:
    await _remove_safe("note", note_id)


async def remove_post_safe(post) -> None:
    await _remove_safe("post", post.id)


async def _remove_safe(kind: str, ref_id: int) -> None:
    if not _available():
        return
    try:
        await asyncio.to_thread(_remove_sync, kind, ref_id)
    except Exception as e:  # noqa: BLE001
        logger.warning("[knowledge] 移除%s %s 索引失败：%s", kind, ref_id, e)


# ---------- 全量重建 / 检索 ----------

async def search(query: str, k: int = SEARCH_K) -> str:
    """向量检索知识库，返回给智能体工具用的 markdown 片段串。"""
    if not _available():
        return "知识库未配置（缺 EMBEDDING_API_KEY）或当前环境不可用，无法检索。"

    def _do() -> list[Document]:
        return get_store().similarity_search(query, k=k)

    try:
        docs = await asyncio.to_thread(_do)
    except Exception as e:  # noqa: BLE001 —— 检索失败降级为提示，不中断对话
        logger.warning("[knowledge] 检索失败：%s", e)
        return f"知识库检索失败：{e}"

    if not docs:
        return "知识库中没有找到相关内容。"

    parts = []
    for i, d in enumerate(docs, 1):
        kind = "笔记" if d.metadata.get("kind") == "note" else "文章"
        parts.append(f"【{i}】来源：{d.metadata.get('title', '')}（{kind}）\n{d.page_content}")
    return "\n\n---\n\n".join(parts)


async def reindex_all(db: AsyncSession) -> dict:
    """全量重建索引（每篇先删旧块再插新块），单项失败跳过并计数。"""
    from app.models.note import Note
    from app.models.post import Post

    if not _available():
        return {"available": False, "notes": 0, "posts": 0, "chunks": 0, "errors": 0}

    notes = (await db.scalars(select(Note))).all()
    posts = (await db.scalars(select(Post).where(Post.status == "published"))).all()

    chunks = 0
    errors = 0
    for n in notes:
        try:
            docs = chunk_content("note", n.id, n.title, n.content_md, n.tags)
            chunks += await asyncio.to_thread(_index_sync, docs)
        except Exception as e:  # noqa: BLE001 —— 单篇失败不影响其余重建
            errors += 1
            logger.warning("[knowledge] 重建笔记 %s 索引失败：%s", n.id, e)
    for p in posts:
        try:
            docs = chunk_content(
                "post", p.id, p.title, p.content_md, p.tags, summary=p.summary or ""
            )
            chunks += await asyncio.to_thread(_index_sync, docs)
        except Exception as e:  # noqa: BLE001
            errors += 1
            logger.warning("[knowledge] 重建文章 %s 索引失败：%s", p.id, e)
    return {
        "available": True,
        "notes": len(notes),
        "posts": len(posts),
        "chunks": chunks,
        "errors": errors,
    }
