"""复盘生成服务：供 API、Kora Agent 工具、以及云端定时调度器共用。"""

import json
from datetime import datetime, timedelta, timezone

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.coding_task import CodingTask
from app.models.digest import Digest
from app.models.learning import LearningItem
from app.models.note import Note
from app.models.project import Project, ProjectTask
from app.models.todo import Todo
from app.services.llm_helper import complete_text


def _ensure_utc(dt: datetime) -> datetime:
    return dt.replace(tzinfo=timezone.utc) if dt.tzinfo is None else dt.astimezone(timezone.utc)


async def generate_and_save_digest(
    db: AsyncSession,
    kind: str = "daily",
    days: int = 1,
) -> Digest:
    """汇总周期内的笔记、待办、项目看板、编码任务和学习进展，生成并落库一条复盘记录。"""
    now = datetime.now(timezone.utc)
    effective_days = 7 if kind == "weekly" and days == 1 else max(1, min(int(days), 90))
    since = now - timedelta(days=effective_days)

    notes = (
        await db.scalars(
            select(Note).where(Note.updated_at >= since).order_by(Note.updated_at.desc()).limit(20)
        )
    ).all()
    todos_all = (await db.scalars(select(Todo).order_by(Todo.created_at.desc()).limit(60))).all()
    todos_done = [
        t for t in todos_all if t.done and t.done_at and _ensure_utc(t.done_at) >= since
    ]
    todos_pending = [t for t in todos_all if not t.done]

    tasks = (
        await db.scalars(
            select(ProjectTask)
            .where(ProjectTask.updated_at >= since)
            .order_by(ProjectTask.updated_at.desc())
            .limit(20)
        )
    ).all()
    projects = {p.id: p.name for p in (await db.scalars(select(Project))).all()}

    coding_tasks = (
        await db.scalars(
            select(CodingTask)
            .where(CodingTask.updated_at >= since)
            .order_by(CodingTask.updated_at.desc())
            .limit(15)
        )
    ).all()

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
        "coding_tasks_active": len(coding_tasks),
        "learning_items": len(learnings),
        "days": effective_days,
    }

    context_lines = [
        f"时间范围：{since.strftime('%Y-%m-%d')} 至 {now.strftime('%Y-%m-%d')}（共 {effective_days} 天）",
        f"统计：{json.dumps(stats, ensure_ascii=False)}",
        "",
        "## 最近记录的笔记：",
        *(
            [
                f"- 《{n.title}》：{n.content_md[:240].replace(chr(10), ' ')}"
                for n in notes
            ]
            or ["- 本周期暂无新增/更新笔记"]
        ),
        "",
        "## 本周期完成的待办：",
        *([f"- [x] {t.title}" for t in todos_done] or ["- 暂无"]),
        "",
        "## 当前尚未完成的待办（高优优先）：",
        *(
            [f"- [ ] {t.title}（优先级 {t.priority}）" for t in todos_pending[:12]]
            or ["- 已全部清空"]
        ),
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
        "## 编码 Agent 产出：",
        *(
            [f"- 《{ct.title}》（状态：{ct.status}，目录：{ct.workspace_path or '未指定'}）" for ct in coding_tasks]
            or ["- 本周期暂无编码任务"]
        ),
        "",
        "## 学习空间进展：",
        *(
            [
                f"- 《{l.title}》（掌握度 {l.mastery}%，状态：{l.status}）"
                for l in learnings
            ]
            or ["- 本周期暂无学习条目更新"]
        ),
    ]
    raw_context = "\n".join(context_lines)

    kind_label = {"daily": "每日复盘", "weekly": "每周复盘", "custom": f"{effective_days}日复盘"}.get(
        kind, f"{effective_days}日复盘"
    )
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
        ai_md = "\n".join(
            [
                "> 未检测到已配置的 AI 模型（可在「系统与 Bot」中填入 API Key 开启深度提炼），以下为 Kora 自动聚合的结构化复盘：",
                "",
                "## 核心进展与亮点",
                f"- 更新笔记 **{len(notes)}** 篇，完成待办 **{len(todos_done)}** 项，推进项目任务 **{len(tasks)}** 项，编码任务 **{len(coding_tasks)}** 项。",
                *([f"- 完成：`{t.title}`" for t in todos_done[:5]]),
                *([f"- 编码：`{ct.title}`（{ct.status}）" for ct in coding_tasks[:3]]),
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
        kind=kind,
        title=title,
        period_start=since,
        period_end=now,
        summary_md=ai_md,
        stats_json=json.dumps(stats, ensure_ascii=False),
    )
    db.add(digest)
    await db.commit()
    await db.refresh(digest)
    return digest
