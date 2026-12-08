import json
from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, Field
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.deps import get_current_user, get_db
from app.models.digest import Digest
from app.models.learning import LearningItem
from app.models.note import Note
from app.models.project import Project, ProjectTask
from app.models.todo import Todo
from app.services.llm_helper import complete_text

router = APIRouter(prefix="/digests", tags=["digests"])


class DigestGenerateIn(BaseModel):
    kind: str = Field(default="daily", pattern="^(daily|weekly|custom)$")
    days: int = Field(default=1, ge=1, le=90)


class DigestOut(BaseModel):
    id: int
    kind: str
    title: str
    period_start: datetime
    period_end: datetime
    summary_md: str
    stats: dict
    created_at: datetime


def _to_out(row: Digest) -> DigestOut:
    try:
        stats = json.loads(row.stats_json or "{}")
    except json.JSONDecodeError:
        stats = {}
    return DigestOut(
        id=row.id,
        kind=row.kind,
        title=row.title,
        period_start=row.period_start,
        period_end=row.period_end,
        summary_md=row.summary_md,
        stats=stats,
        created_at=row.created_at,
    )


@router.get("", response_model=list[DigestOut])
async def list_digests(
    db: AsyncSession = Depends(get_db),
    _user=Depends(get_current_user),
):
    rows = (await db.scalars(select(Digest).order_by(Digest.created_at.desc()).limit(40))).all()
    return [_to_out(r) for r in rows]


@router.post("/generate", response_model=DigestOut, status_code=status.HTTP_201_CREATED)
async def generate_digest(
    body: DigestGenerateIn,
    db: AsyncSession = Depends(get_db),
    _user=Depends(get_current_user),
):
    now = datetime.now(timezone.utc)
    days = 7 if body.kind == "weekly" and body.days == 1 else body.days
    since = now - timedelta(days=days)

    notes = (
        await db.scalars(
            select(Note).where(Note.updated_at >= since).order_by(Note.updated_at.desc()).limit(20)
        )
    ).all()
    todos_all = (await db.scalars(select(Todo).order_by(Todo.created_at.desc()).limit(40))).all()
    todos_done = [t for t in todos_all if t.done and t.done_at and t.done_at.replace(tzinfo=timezone.utc) >= since]
    todos_pending = [t for t in todos_all if not t.done]

    tasks = (
        await db.scalars(
            select(ProjectTask)
            .where(ProjectTask.updated_at >= since)
            .order_by(ProjectTask.updated_at.desc())
            .limit(20)
        )
    ).all()
    projects = {
        p.id: p.name for p in (await db.scalars(select(Project))).all()
    }
    learnings = (
        await db.scalars(
            select(LearningItem)
            .where(LearningItem.updated_at >= since)
            .order_by(LearningItem.updated_at.desc())
            .limit(12)
        )
    ).all()

    stats = {
        "notes_updated": len(notes),
        "todos_completed": len(todos_done),
        "todos_pending": len(todos_pending),
        "project_tasks_active": len(tasks),
        "learning_items": len(learnings),
        "days": days,
    }

    # 拼装原始上下文供 AI 提炼
    context_lines = [
        f"时间范围：{since.strftime('%Y-%m-%d')} 至 {now.strftime('%Y-%m-%d')}（共 {days} 天）",
        f"统计：{json.dumps(stats, ensure_ascii=False)}",
        "",
        "## 最近记录的笔记：",
        *([f"- 《{n.title}》：{n.content_md[:240].replace(chr(10), ' ')}" for n in notes] or ["- 本周期暂无新增/更新笔记"]),
        "",
        "## 本周期完成的待办：",
        *([f"- [x] {t.title}" for t in todos_done] or ["- 暂无"]),
        "",
        "## 当前尚未完成的待办（高优优先）：",
        *([f"- [ ] {t.title}（优先级 {t.priority}）" for t in todos_pending[:12]] or ["- 已全部清空"]),
        "",
        "## 项目看板动态：",
        *(
            [
                f"- [{projects.get(tk.project_id, '项目')}] {tk.title}（状态：{tk.status}，负责人：{tk.assignee}）"
                for tk in tasks
            ]
            or ["- 本周期暂无项目看板变更"]
        ),
        "",
        "## 学习空间进展：",
        *(
            [f"- 《{l.title}》（掌握度 {l.mastery}%，状态：{l.status}）" for l in learnings]
            or ["- 本周期暂无学习条目更新"]
        ),
    ]
    raw_context = "\n".join(context_lines)

    kind_label = {"daily": "每日复盘", "weekly": "每周复盘", "custom": f"{days}日复盘"}[body.kind]
    title = f"{now.strftime('%Y-%m-%d')} · {kind_label}"

    ai_md = await complete_text(
        system_prompt=(
            "你是 Kora 个人智能工作台的复盘助手。请基于用户的真实记录，输出一份结构清晰、克制务实的中文 Markdown 复盘报告。"
            "必须包含四个二级标题：1) ## 核心进展与亮点 2) ## 知识与学习沉淀 3) ## 待办与项目阻塞点 4) ## 下一步行动建议（给出3条具体可执行动作）。"
            "不要编造数据，严格依据提供的材料。"
        ),
        user_prompt=raw_context,
    )

    if not ai_md:
        # 未配置大模型 Key 时的结构化兜底报告
        ai_md = "\n".join(
            [
                f"> 未检测到已配置的 AI 模型（可在「系统与 Bot」中填入 API Key 开启深度提炼），以下为 Kora 自动聚合的结构化复盘：",
                "",
                "## 核心进展与亮点",
                f"- 更新笔记 **{len(notes)}** 篇，完成待办 **{len(todos_done)}** 项，推进项目任务 **{len(tasks)}** 项。",
                *([f"- 完成：`{t.title}`" for t in todos_done[:5]]),
                "",
                "## 知识与学习沉淀",
                *([f"- 笔记《{n.title}》" for n in notes[:6]] or ["- 本周期暂无笔记记录"]),
                *([f"- 学习《{l.title}》（掌握度 {l.mastery}%）" for l in learnings[:5]]),
                "",
                "## 待办与项目阻塞点",
                *([f"- 待处理：{t.title}" for t in todos_pending[:6]] or ["- 当前无未完成待办"]),
                "",
                "## 下一步行动建议",
                "1. 优先清掉高优先级未完成待办，避免堆积。",
                "2. 将本周零散笔记提炼成一篇结构化文章或项目任务。",
                "3. 在学习空间复习未掌握的闪卡，巩固新知识。",
            ]
        )

    digest = Digest(
        kind=body.kind,
        title=title,
        period_start=since,
        period_end=now,
        summary_md=ai_md,
        stats_json=json.dumps(stats, ensure_ascii=False),
    )
    db.add(digest)
    await db.commit()
    await db.refresh(digest)
    return _to_out(digest)


@router.delete("/{digest_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_digest(
    digest_id: int,
    db: AsyncSession = Depends(get_db),
    _user=Depends(get_current_user),
):
    row = await db.get(Digest, digest_id)
    if not row:
        raise HTTPException(status_code=404, detail="复盘记录不存在")
    await db.delete(row)
    await db.commit()
