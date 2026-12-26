"""工作台中枢 API：Command Center 聚合总览、跨模块全局搜索、统一速记收件箱、长期记忆管理。"""

import json
import logging
from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException, Query, status
from pydantic import BaseModel, Field
from sqlalchemy import func, or_, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.deps import get_current_user, get_current_user_media, get_db
from app.models.chat import ChatSession
from app.models.coding_task import CodingTask
from app.models.digest import Digest
from app.models.learning import LearningItem
from app.models.mail import MailAccount, MailMessage
from app.models.memory import AgentMemory
from app.models.note import Note
from app.models.post import Post
from app.models.project import Project, ProjectTask
from app.models.todo import Todo
from app.models.vault import VaultItem
from app.services import knowledge_service

logger = logging.getLogger("uvicorn.error")

router = APIRouter(prefix="/workbench", tags=["workbench"])


# ---------- Schemas ----------


class SearchHit(BaseModel):
    kind: str  # note | todo | project | project_task | coding | learning | digest | post
    id: int
    title: str
    snippet: str = ""
    badge: str = ""
    route: str
    updated_at: datetime | None = None


class QuickCaptureIn(BaseModel):
    kind: str = Field(default="note", pattern="^(note|todo|learning|project_task|memory)$")
    title: str = Field(default="", max_length=300)
    content: str = Field(default="", max_length=10000)
    tags: list[str] = Field(default_factory=list)
    priority: int = Field(default=1, ge=0, le=2)
    due_date: datetime | None = None
    project_id: int | None = None
    memory_kind: str = Field(default="fact", pattern="^(fact|preference|plan)$")
    is_public: bool = False


class QuickCaptureOut(BaseModel):
    kind: str
    id: int
    title: str
    route: str
    message: str


class MemoryIn(BaseModel):
    content: str = Field(min_length=1, max_length=500)
    kind: str = Field(default="fact", pattern="^(fact|preference|plan)$")


class MemoryOut(BaseModel):
    id: int
    content: str
    kind: str
    source: str
    created_at: datetime

    model_config = {"from_attributes": True}


# ---------- Helpers ----------


def _snippet(text: str, query: str = "", max_len: int = 120) -> str:
    clean = " ".join((text or "").split())
    if not clean:
        return ""
    if query:
        idx = clean.lower().find(query.lower())
        if idx > 24:
            start = max(0, idx - 24)
            return "…" + clean[start : start + max_len] + ("…" if start + max_len < len(clean) else "")
    return clean[:max_len] + ("…" if len(clean) > max_len else "")


def _count_pending_cards(flashcards_json: str) -> tuple[int, int]:
    try:
        cards = json.loads(flashcards_json or "[]")
        if not isinstance(cards, list):
            return 0, 0
        total = len(cards)
        pending = sum(1 for c in cards if isinstance(c, dict) and not c.get("mastered"))
        return pending, total
    except Exception:
        return 0, 0


# ---------- Command Center 聚合总览 ----------


@router.get("/overview")
async def workbench_overview(
    db: AsyncSession = Depends(get_db),
    _user=Depends(get_current_user),
):
    """单次请求聚合工作台全部核心态势，供总览页 Command Center 渲染。"""
    notes = (await db.scalars(select(Note).order_by(Note.updated_at.desc()).limit(200))).all()
    todos = (await db.scalars(select(Todo).order_by(Todo.done.asc(), Todo.priority.desc(), Todo.created_at.desc()).limit(200))).all()
    posts = (await db.scalars(select(Post).order_by(Post.updated_at.desc()).limit(200))).all()
    projects = (await db.scalars(select(Project).order_by(Project.updated_at.desc()).limit(50))).all()
    project_tasks = (await db.scalars(select(ProjectTask).order_by(ProjectTask.updated_at.desc()).limit(200))).all()
    coding_tasks = (await db.scalars(select(CodingTask).order_by(CodingTask.updated_at.desc()).limit(30))).all()
    learnings = (await db.scalars(select(LearningItem).order_by(LearningItem.updated_at.desc()).limit(50))).all()
    digests = (await db.scalars(select(Digest).order_by(Digest.created_at.desc()).limit(5))).all()
    memories = (await db.scalars(select(AgentMemory).order_by(AgentMemory.id.desc()).limit(10))).all()
    sessions_count = await db.scalar(select(func.count()).select_from(ChatSession)) or 0
    memories_total = await db.scalar(select(func.count()).select_from(AgentMemory)) or 0
    digests_total = await db.scalar(select(func.count()).select_from(Digest)) or 0
    mail_accounts_total = await db.scalar(select(func.count()).select_from(MailAccount)) or 0
    mail_unread_total = (
        await db.scalar(
            select(func.count())
            .select_from(MailMessage)
            .where(MailMessage.folder == "INBOX", MailMessage.is_read.is_(False))
        )
        or 0
    )
    recent_mail_rows = (
        await db.scalars(
            select(MailMessage)
            .where(MailMessage.folder == "INBOX")
            .order_by(MailMessage.received_at.desc())
            .limit(5)
        )
    ).all()

    pending_todos = [t for t in todos if not t.done]
    active_projects = [p for p in projects if p.status == "active"]
    open_project_tasks = [tk for tk in project_tasks if tk.status != "done"]
    running_coding = [ct for ct in coding_tasks if ct.status in ("running", "queued")]

    task_counts_by_project: dict[int, tuple[int, int]] = {}
    for tk in project_tasks:
        total_p, done_p = task_counts_by_project.get(tk.project_id, (0, 0))
        task_counts_by_project[tk.project_id] = (total_p + 1, done_p + (1 if tk.status == "done" else 0))

    flashcards_pending = 0
    recent_learning = []
    for item in learnings:
        pending_c, total_c = _count_pending_cards(item.flashcards_json)
        flashcards_pending += pending_c
        if len(recent_learning) < 5:
            recent_learning.append(
                {
                    "id": item.id,
                    "title": item.title,
                    "status": item.status,
                    "mastery": item.mastery,
                    "pending_cards": pending_c,
                    "total_cards": total_c,
                    "updated_at": item.updated_at,
                }
            )

    latest_digest = None
    if digests:
        d = digests[0]
        try:
            d_stats = json.loads(d.stats_json or "{}")
        except json.JSONDecodeError:
            d_stats = {}
        latest_digest = {
            "id": d.id,
            "kind": d.kind,
            "title": d.title,
            "summary_md": d.summary_md,
            "stats": d_stats,
            "created_at": d.created_at,
        }

    return {
        "counts": {
            "notes": len(notes),
            "todos_pending": len(pending_todos),
            "todos_total": len(todos),
            "projects_active": len(active_projects),
            "projects_total": len(projects),
            "project_tasks_open": len(open_project_tasks),
            "coding_running": len(running_coding),
            "coding_total": len(coding_tasks),
            "learning_total": len(learnings),
            "flashcards_pending": flashcards_pending,
            "posts_published": sum(1 for p in posts if p.status == "published"),
            "posts_draft": sum(1 for p in posts if p.status == "draft"),
            "sessions": sessions_count,
            "digests": digests_total,
            "memories": memories_total,
            "mail_accounts": mail_accounts_total,
            "mail_unread": mail_unread_total,
        },
        "urgent_todos": [
            {
                "id": t.id,
                "title": t.title,
                "notes": t.notes,
                "priority": t.priority,
                "due_date": t.due_date,
                "done": t.done,
                "created_at": t.created_at,
            }
            for t in pending_todos[:8]
        ],
        "active_projects": [
            {
                "id": p.id,
                "name": p.name,
                "description": p.description,
                "status": p.status,
                "color": p.color,
                "progress": p.progress,
                "repo_path": p.repo_path,
                "task_count": task_counts_by_project.get(p.id, (0, 0))[0],
                "done_count": task_counts_by_project.get(p.id, (0, 0))[1],
                "updated_at": p.updated_at,
            }
            for p in active_projects[:5]
        ],
        "recent_coding_tasks": [
            {
                "id": ct.id,
                "project_id": ct.project_id,
                "title": ct.title,
                "status": ct.status,
                "workspace_path": ct.workspace_path,
                "updated_at": ct.updated_at,
            }
            for ct in coding_tasks[:5]
        ],
        "recent_learning": recent_learning,
        "latest_digest": latest_digest,
        "recent_notes": [
            {
                "id": n.id,
                "title": n.title,
                "tags": n.tags or [],
                "pinned": n.pinned,
                "is_public": n.is_public,
                "updated_at": n.updated_at,
            }
            for n in notes[:6]
        ],
        "recent_memories": [
            {
                "id": m.id,
                "content": m.content,
                "kind": m.kind,
                "created_at": m.created_at,
            }
            for m in memories[:6]
        ],
        "recent_mails": [
            {
                "id": mm.id,
                "account_id": mm.account_id,
                "subject": mm.subject,
                "sender_name": mm.sender_name,
                "sender_email": mm.sender_email,
                "snippet": mm.snippet,
                "is_read": mm.is_read,
                "received_at": mm.received_at,
            }
            for mm in recent_mail_rows
        ],
    }


# ---------- 全局跨模块搜索（Cmd+K） ----------


@router.get("/search", response_model=list[SearchHit])
async def global_search(
    q: str = Query(default="", max_length=200),
    limit: int = Query(default=24, ge=1, le=60),
    db: AsyncSession = Depends(get_db),
    _user=Depends(get_current_user),
):
    """跨模块全文检索：覆盖笔记、待办、项目、项目任务、编码会话、学习空间、复盘、邮箱与博客文章。"""
    keyword = q.strip()
    if not keyword:
        return []

    like = f"%{keyword}%"
    per_bucket = max(4, min(8, limit))
    hits: list[SearchHit] = []

    mails = (
        await db.scalars(
            select(MailMessage)
            .where(
                or_(
                    MailMessage.subject.ilike(like),
                    MailMessage.sender_name.ilike(like),
                    MailMessage.sender_email.ilike(like),
                    MailMessage.snippet.ilike(like),
                    MailMessage.body_text.ilike(like),
                )
            )
            .order_by(MailMessage.received_at.desc())
            .limit(per_bucket)
        )
    ).all()
    for mm in mails:
        hits.append(
            SearchHit(
                kind="mail",
                id=mm.id,
                title=mm.subject or "（无主题邮件）",
                snippet=_snippet(
                    f"{mm.sender_name or mm.sender_email} · {mm.snippet or mm.body_text}",
                    keyword,
                ),
                badge="未读邮件" if not mm.is_read else ("已发邮件" if mm.folder == "SENT" else "邮件"),
                route="/admin/mail",
                updated_at=mm.received_at,
            )
        )

    notes = (
        await db.scalars(
            select(Note)
            .where(or_(Note.title.ilike(like), Note.content_md.ilike(like)))
            .order_by(Note.updated_at.desc())
            .limit(per_bucket)
        )
    ).all()
    for n in notes:
        hits.append(
            SearchHit(
                kind="note",
                id=n.id,
                title=n.title,
                snippet=_snippet(n.content_md, keyword),
                badge="笔记",
                route="/admin/notes",
                updated_at=n.updated_at,
            )
        )

    todos = (
        await db.scalars(
            select(Todo)
            .where(or_(Todo.title.ilike(like), Todo.notes.ilike(like)))
            .order_by(Todo.done.asc(), Todo.priority.desc(), Todo.created_at.desc())
            .limit(per_bucket)
        )
    ).all()
    for t in todos:
        hits.append(
            SearchHit(
                kind="todo",
                id=t.id,
                title=t.title,
                snippet=_snippet(t.notes, keyword),
                badge="已完成" if t.done else ("高优待办" if t.priority == 2 else "待办"),
                route="/admin/todos",
                updated_at=t.created_at,
            )
        )

    projects = (
        await db.scalars(
            select(Project)
            .where(or_(Project.name.ilike(like), Project.description.ilike(like), Project.repo_path.ilike(like)))
            .order_by(Project.updated_at.desc())
            .limit(per_bucket)
        )
    ).all()
    for p in projects:
        hits.append(
            SearchHit(
                kind="project",
                id=p.id,
                title=p.name,
                snippet=_snippet(p.description or p.repo_path, keyword),
                badge=f"项目 {p.progress}%",
                route="/admin/projects",
                updated_at=p.updated_at,
            )
        )

    tasks = (
        await db.scalars(
            select(ProjectTask)
            .where(or_(ProjectTask.title.ilike(like), ProjectTask.description.ilike(like)))
            .order_by(ProjectTask.updated_at.desc())
            .limit(per_bucket)
        )
    ).all()
    for tk in tasks:
        hits.append(
            SearchHit(
                kind="project_task",
                id=tk.id,
                title=tk.title,
                snippet=_snippet(tk.description, keyword),
                badge=f"看板 · {tk.status}",
                route="/admin/projects",
                updated_at=tk.updated_at,
            )
        )

    coding_tasks = (
        await db.scalars(
            select(CodingTask)
            .where(
                or_(
                    CodingTask.title.ilike(like),
                    CodingTask.instruction.ilike(like),
                    CodingTask.workspace_path.ilike(like),
                )
            )
            .order_by(CodingTask.updated_at.desc())
            .limit(per_bucket)
        )
    ).all()
    for ct in coding_tasks:
        hits.append(
            SearchHit(
                kind="coding",
                id=ct.id,
                title=ct.title,
                snippet=_snippet(ct.instruction, keyword),
                badge=f"编码 · {ct.status}",
                route="/admin/coding",
                updated_at=ct.updated_at,
            )
        )

    learnings = (
        await db.scalars(
            select(LearningItem)
            .where(
                or_(
                    LearningItem.title.ilike(like),
                    LearningItem.summary_md.ilike(like),
                    LearningItem.source_url.ilike(like),
                )
            )
            .order_by(LearningItem.updated_at.desc())
            .limit(per_bucket)
        )
    ).all()
    for item in learnings:
        hits.append(
            SearchHit(
                kind="learning",
                id=item.id,
                title=item.title,
                snippet=_snippet(item.summary_md or item.source_url, keyword),
                badge=f"学习 {item.mastery}%",
                route="/admin/learning",
                updated_at=item.updated_at,
            )
        )

    digests = (
        await db.scalars(
            select(Digest)
            .where(or_(Digest.title.ilike(like), Digest.summary_md.ilike(like)))
            .order_by(Digest.created_at.desc())
            .limit(per_bucket)
        )
    ).all()
    for d in digests:
        hits.append(
            SearchHit(
                kind="digest",
                id=d.id,
                title=d.title,
                snippet=_snippet(d.summary_md, keyword),
                badge="复盘",
                route="/admin/digests",
                updated_at=d.created_at,
            )
        )

    vault_items = (
        await db.scalars(
            select(VaultItem)
            .where(
                or_(
                    VaultItem.title.ilike(like),
                    VaultItem.content_text.ilike(like),
                    VaultItem.file_name.ilike(like),
                )
            )
            .order_by(VaultItem.pinned.desc(), VaultItem.updated_at.desc())
            .limit(per_bucket)
        )
    ).all()
    vault_labels = {"clip": "剪贴板", "file": "云端文件", "bookmark": "书签"}
    for v in vault_items:
        hits.append(
            SearchHit(
                kind="vault",
                id=v.id,
                title=v.title or v.file_name or "中转站条目",
                snippet=_snippet(v.content_text or v.file_name, keyword),
                badge=vault_labels.get(v.kind, "中转站"),
                route="/admin/vault",
                updated_at=v.updated_at,
            )
        )

    posts = (
        await db.scalars(
            select(Post)
            .where(or_(Post.title.ilike(like), Post.summary.ilike(like), Post.content_md.ilike(like)))
            .order_by(Post.updated_at.desc())
            .limit(per_bucket)
        )
    ).all()
    for post in posts:
        hits.append(
            SearchHit(
                kind="post",
                id=post.id,
                title=post.title,
                snippet=_snippet(post.summary or post.content_md, keyword),
                badge="已发布" if post.status == "published" else "文章草稿",
                route="/admin/posts",
                updated_at=post.updated_at,
            )
        )

    # 标题精确命中排前，其次按更新时间倒序
    q_low = keyword.lower()
    hits.sort(
        key=lambda h: (
            0 if q_low in h.title.lower() else 1,
            -(h.updated_at.timestamp() if h.updated_at else 0.0),
        )
    )
    return hits[:limit]


# ---------- 统一速记收件箱（总览页、Cmd+K、PAT 外部快捷收集共用） ----------


@router.post("/quick-capture", response_model=QuickCaptureOut, status_code=status.HTTP_201_CREATED)
async def quick_capture(
    body: QuickCaptureIn,
    db: AsyncSession = Depends(get_db),
    _user=Depends(get_current_user),
):
    """统一入口：一键收集为笔记 / 待办 / 学习主题 / 项目任务 / 长期记忆。"""
    raw_title = body.title.strip()
    raw_content = body.content.strip()
    if not raw_title and not raw_content:
        raise HTTPException(status_code=400, detail="标题和内容不能同时为空")

    if body.kind == "todo":
        title = (raw_title or raw_content.splitlines()[0])[:300]
        notes_text = raw_content if raw_title else "\n".join(raw_content.splitlines()[1:]).strip()
        todo = Todo(
            title=title,
            notes=notes_text,
            priority=body.priority,
            due_date=body.due_date,
            done=False,
        )
        db.add(todo)
        await db.commit()
        await db.refresh(todo)
        return QuickCaptureOut(
            kind="todo",
            id=todo.id,
            title=todo.title,
            route="/admin/todos",
            message=f"已创建待办「{todo.title}」",
        )

    if body.kind == "learning":
        topic = raw_title or raw_content
        is_url = topic.startswith("http://") or topic.startswith("https://")
        item = LearningItem(
            title=topic[:240],
            source_url=topic[:1000] if is_url else "",
            source_type="url" if is_url else "topic",
            status="queued",
            mastery=0,
            summary_md=raw_content if (raw_title and raw_content) else f"# {topic[:240]}\n\n待在学习空间展开拆解。",
            flashcards_json="[]",
            tags_json=json.dumps(body.tags or ["速记收集"], ensure_ascii=False),
        )
        db.add(item)
        await db.commit()
        await db.refresh(item)
        return QuickCaptureOut(
            kind="learning",
            id=item.id,
            title=item.title,
            route="/admin/learning",
            message=f"已加入学习空间「{item.title}」",
        )

    if body.kind == "project_task":
        project_id = body.project_id
        if project_id is None:
            proj = await db.scalar(
                select(Project).where(Project.status == "active").order_by(Project.updated_at.desc()).limit(1)
            )
            if proj is None:
                raise HTTPException(status_code=400, detail="当前没有活跃项目，请先创建一个项目")
            project_id = proj.id
        else:
            proj = await db.get(Project, project_id)
            if proj is None:
                raise HTTPException(status_code=404, detail="目标项目不存在")
        title = (raw_title or raw_content.splitlines()[0])[:300]
        task = ProjectTask(
            project_id=project_id,
            title=title,
            description=raw_content if raw_title else "",
            status="backlog",
            priority=body.priority,
            assignee="me",
            due_date=body.due_date,
        )
        db.add(task)
        await db.flush()
        total = await db.scalar(
            select(func.count()).select_from(ProjectTask).where(ProjectTask.project_id == project_id)
        ) or 0
        done = await db.scalar(
            select(func.count())
            .select_from(ProjectTask)
            .where(ProjectTask.project_id == project_id, ProjectTask.status == "done")
        ) or 0
        proj.progress = round((done / total) * 100) if total else 0
        await db.commit()
        await db.refresh(task)
        return QuickCaptureOut(
            kind="project_task",
            id=task.id,
            title=task.title,
            route="/admin/projects",
            message=f"已添加到项目「{proj.name}」：{task.title}",
        )

    if body.kind == "memory":
        text = (raw_content or raw_title)[:500]
        mem = AgentMemory(content=text, kind=body.memory_kind, source="manual")
        db.add(mem)
        await db.commit()
        await db.refresh(mem)
        return QuickCaptureOut(
            kind="memory",
            id=mem.id,
            title=mem.content[:60],
            route="/admin/settings",
            message="已写入 Kora 长期记忆",
        )

    # default: note
    title = (raw_title or raw_content.splitlines()[0][:60])[:200] or "速记"
    content_md = raw_content or raw_title
    note = Note(
        title=title,
        content_md=content_md,
        tags=body.tags or ["收件箱"],
        is_public=body.is_public,
    )
    db.add(note)
    await db.commit()
    await db.refresh(note)
    try:
        await knowledge_service.index_note_safe(note)
    except Exception as e:  # noqa: BLE001
        logger.warning("[workbench] quick-capture 笔记索引失败：%s", e)
    return QuickCaptureOut(
        kind="note",
        id=note.id,
        title=note.title,
        route="/admin/notes",
        message=f"已保存笔记《{note.title}》",
    )


# ---------- 长期记忆管理 ----------


@router.get("/memories", response_model=list[MemoryOut])
async def list_memories(
    db: AsyncSession = Depends(get_db),
    _user=Depends(get_current_user),
):
    rows = (await db.scalars(select(AgentMemory).order_by(AgentMemory.id.desc()).limit(100))).all()
    return list(rows)


@router.post("/memories", response_model=MemoryOut, status_code=status.HTTP_201_CREATED)
async def create_memory(
    body: MemoryIn,
    db: AsyncSession = Depends(get_db),
    _user=Depends(get_current_user),
):
    row = AgentMemory(content=body.content.strip(), kind=body.kind, source="manual")
    db.add(row)
    await db.commit()
    await db.refresh(row)
    return row


@router.delete("/memories/{memory_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_memory(
    memory_id: int,
    db: AsyncSession = Depends(get_db),
    _user=Depends(get_current_user),
):
    row = await db.get(AgentMemory, memory_id)
    if not row:
        raise HTTPException(status_code=404, detail="记忆不存在")
    await db.delete(row)
    await db.commit()


# ---------- P3 数据主权：全量一键导出备份（JSON / Markdown+JSON Zip） ----------


def _safe_export_slug(text: str, fallback: str) -> str:
    import re

    clean = re.sub(r'[\\/:*?"<>|\r\n]+', "_", (text or "").strip())
    clean = re.sub(r"\s+", "-", clean).strip("._-")
    return (clean[:60] or fallback)


def _iso(dt: datetime | None) -> str | None:
    return dt.isoformat() if dt else None


@router.get("/export")
async def export_workbench_backup(
    format: str = Query(default="zip", pattern="^(zip|json)$"),
    db: AsyncSession = Depends(get_db),
    _user=Depends(get_current_user_media),
):
    """全量导出个人工作台数据（绝不含密码、JWT 密钥、AI API Key 或 PAT 哈希）。"""
    import io
    import zipfile
    from datetime import timezone as tz
    from fastapi.responses import Response
    from app.models.profile import Profile

    profile = await db.scalar(select(Profile).limit(1))
    notes = (await db.scalars(select(Note).order_by(Note.id))).all()
    posts = (await db.scalars(select(Post).order_by(Post.id))).all()
    todos = (await db.scalars(select(Todo).order_by(Todo.id))).all()
    projects = (await db.scalars(select(Project).order_by(Project.id))).all()
    project_tasks = (await db.scalars(select(ProjectTask).order_by(ProjectTask.id))).all()
    digests = (await db.scalars(select(Digest).order_by(Digest.id))).all()
    learnings = (await db.scalars(select(LearningItem).order_by(LearningItem.id))).all()
    coding_tasks = (await db.scalars(select(CodingTask).order_by(CodingTask.id))).all()
    memories = (await db.scalars(select(AgentMemory).order_by(AgentMemory.id))).all()
    vault_items = (await db.scalars(select(VaultItem).order_by(VaultItem.id))).all()
    mail_accounts = (await db.scalars(select(MailAccount).order_by(MailAccount.id))).all()
    mail_messages = (await db.scalars(select(MailMessage).order_by(MailMessage.id))).all()

    now = datetime.now(tz.utc)
    stamp = now.strftime("%Y%m%d-%H%M%S")

    payload = {
        "exported_at": now.isoformat(),
        "version": "kora-backup-v1",
        "profile": {
            "display_name": profile.display_name,
            "headline": profile.headline,
            "bio": profile.bio,
            "avatar_url": profile.avatar_url,
            "links": profile.links or [],
        }
        if profile
        else None,
        "notes": [
            {
                "id": n.id,
                "title": n.title,
                "content_md": n.content_md,
                "tags": n.tags or [],
                "pinned": n.pinned,
                "is_public": n.is_public,
                "created_at": _iso(n.created_at),
                "updated_at": _iso(n.updated_at),
            }
            for n in notes
        ],
        "posts": [
            {
                "id": p.id,
                "title": p.title,
                "slug": p.slug,
                "summary": p.summary,
                "content_md": p.content_md,
                "tags": p.tags or [],
                "status": p.status,
                "published_at": _iso(p.published_at),
                "created_at": _iso(p.created_at),
                "updated_at": _iso(p.updated_at),
            }
            for p in posts
        ],
        "todos": [
            {
                "id": t.id,
                "title": t.title,
                "notes": t.notes,
                "priority": t.priority,
                "due_date": _iso(t.due_date),
                "done": t.done,
                "done_at": _iso(t.done_at),
                "created_at": _iso(t.created_at),
            }
            for t in todos
        ],
        "projects": [
            {
                "id": pr.id,
                "name": pr.name,
                "description": pr.description,
                "status": pr.status,
                "repo_path": pr.repo_path,
                "color": pr.color,
                "progress": pr.progress,
                "created_at": _iso(pr.created_at),
                "updated_at": _iso(pr.updated_at),
            }
            for pr in projects
        ],
        "project_tasks": [
            {
                "id": tk.id,
                "project_id": tk.project_id,
                "title": tk.title,
                "description": tk.description,
                "status": tk.status,
                "priority": tk.priority,
                "assignee": tk.assignee,
                "due_date": _iso(tk.due_date),
                "created_at": _iso(tk.created_at),
                "updated_at": _iso(tk.updated_at),
            }
            for tk in project_tasks
        ],
        "digests": [
            {
                "id": d.id,
                "kind": d.kind,
                "title": d.title,
                "period_start": _iso(d.period_start),
                "period_end": _iso(d.period_end),
                "summary_md": d.summary_md,
                "created_at": _iso(d.created_at),
            }
            for d in digests
        ],
        "learning_items": [
            {
                "id": item.id,
                "title": item.title,
                "source_url": item.source_url,
                "source_type": item.source_type,
                "status": item.status,
                "mastery": item.mastery,
                "summary_md": item.summary_md,
                "flashcards_json": item.flashcards_json,
                "tags_json": item.tags_json,
                "created_at": _iso(item.created_at),
                "updated_at": _iso(item.updated_at),
            }
            for item in learnings
        ],
        "coding_tasks": [
            {
                "id": ct.id,
                "project_id": ct.project_id,
                "workspace_path": ct.workspace_path,
                "title": ct.title,
                "instruction": ct.instruction,
                "status": ct.status,
                "plan_md": ct.plan_md,
                "created_at": _iso(ct.created_at),
                "updated_at": _iso(ct.updated_at),
            }
            for ct in coding_tasks
        ],
        "memories": [
            {
                "id": m.id,
                "content": m.content,
                "kind": m.kind,
                "source": m.source,
                "created_at": _iso(m.created_at),
            }
            for m in memories
        ],
        "vault_items": [
            {
                "id": v.id,
                "kind": v.kind,
                "title": v.title,
                "content_text": v.content_text,
                "file_name": v.file_name,
                "mime_type": v.mime_type,
                "size_bytes": v.size_bytes,
                "pinned": v.pinned,
                "created_at": _iso(v.created_at),
                "updated_at": _iso(v.updated_at),
            }
            for v in vault_items
        ],
        "mail_accounts": [
            {
                "id": ma.id,
                "email_address": ma.email_address,
                "display_name": ma.display_name,
                "provider": ma.provider,
                "auth_type": ma.auth_type,
                "imap_host": ma.imap_host,
                "smtp_host": ma.smtp_host,
                "enabled": ma.enabled,
                "created_at": _iso(ma.created_at),
            }
            for ma in mail_accounts
        ],
        "mail_messages": [
            {
                "id": mm.id,
                "account_id": mm.account_id,
                "folder": mm.folder,
                "subject": mm.subject,
                "sender_name": mm.sender_name,
                "sender_email": mm.sender_email,
                "recipients": mm.recipients,
                "snippet": mm.snippet,
                "body_text": mm.body_text,
                "is_read": mm.is_read,
                "is_starred": mm.is_starred,
                "ai_summary": mm.ai_summary,
                "received_at": _iso(mm.received_at),
            }
            for mm in mail_messages
        ],
    }

    backup_json = json.dumps(payload, ensure_ascii=False, indent=2)
    if format == "json":
        return Response(
            content=backup_json.encode("utf-8"),
            media_type="application/json; charset=utf-8",
            headers={"Content-Disposition": f'attachment; filename="kora-backup-{stamp}.json"'},
        )

    buf = io.BytesIO()
    with zipfile.ZipFile(buf, "w", compression=zipfile.ZIP_DEFLATED) as zf:
        zf.writestr("backup.json", backup_json)
        for n in notes:
            fname = f"notes/{n.id:04d}-{_safe_export_slug(n.title, 'note')}.md"
            tags_str = ", ".join(n.tags or [])
            md = f"---\ntitle: {n.title}\ntags: [{tags_str}]\npublic: {str(n.is_public).lower()}\n---\n\n{n.content_md}\n"
            zf.writestr(fname, md)
        for p in posts:
            fname = f"posts/{p.id:04d}-{_safe_export_slug(p.slug or p.title, 'post')}.md"
            md = f"---\ntitle: {p.title}\nslug: {p.slug}\nstatus: {p.status}\n---\n\n{p.content_md}\n"
            zf.writestr(fname, md)
        for d in digests:
            fname = f"digests/{d.id:04d}-{_safe_export_slug(d.title, 'digest')}.md"
            zf.writestr(fname, f"# {d.title}\n\n{d.summary_md}\n")
        for item in learnings:
            fname = f"learning/{item.id:04d}-{_safe_export_slug(item.title, 'learning')}.md"
            zf.writestr(fname, f"# {item.title}\n\n{item.summary_md}\n")

    return Response(
        content=buf.getvalue(),
        media_type="application/zip",
        headers={"Content-Disposition": f'attachment; filename="kora-backup-{stamp}.zip"'},
    )
