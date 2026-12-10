"""Kora OS 全站中枢工具箱：让 AI 智能体跨模块读写工作台数据。

覆盖模块：
  - 工作台概览：get_workbench_overview
  - 待办管理：list_todos / complete_todo
  - 笔记检索：list_notes
  - 项目看板：list_projects / create_project_task / update_project_task_status
  - 学习空间：list_learning_items / create_learning_item
  - 复盘摘要：list_digests
  - 云端编程：list_coding_tasks / create_coding_task
"""

import json
import re
from datetime import datetime, timezone

from langchain_core.tools import tool
from sqlalchemy import func, select

from app.db.session import SessionLocal
from app.models.coding_task import CodingTask
from app.models.digest import Digest
from app.models.learning import LearningItem
from app.models.note import Note
from app.models.project import Project, ProjectTask
from app.models.todo import Todo
from app.services.llm_helper import complete_text

_PRIORITY_LABEL = {0: "低", 1: "中", 2: "高"}
_VALID_TASK_STATUSES = ("backlog", "in_progress", "review", "done")
_VALID_ASSIGNEES = ("me", "bot", "coding_agent", "media_agent")
_TASK_STATUS_LABEL = {
    "backlog": "待规划",
    "in_progress": "进行中",
    "review": "待审查",
    "done": "已完成",
}


async def _recompute_project_progress(db, project_id: int) -> int:
    total = (
        await db.scalar(
            select(func.count()).select_from(ProjectTask).where(ProjectTask.project_id == project_id)
        )
        or 0
    )
    done = (
        await db.scalar(
            select(func.count())
            .select_from(ProjectTask)
            .where(ProjectTask.project_id == project_id, ProjectTask.status == "done")
        )
        or 0
    )
    progress = round((done / total) * 100) if total else 0
    proj = await db.get(Project, project_id)
    if proj is not None:
        proj.progress = progress
    return progress


# ---------- 全局概览 ----------


@tool
async def get_workbench_overview() -> str:
    """获取 Kora 工作台全站实时概览（待办、活跃项目、学习进展、最近笔记、编程任务、最新复盘）。
    当用户问「今天有什么安排 / 总结工作台现状 / 最近进展如何」时优先调用。"""
    async with SessionLocal() as db:
        pending_todos = (
            await db.scalars(
                select(Todo)
                .where(Todo.done.is_(False))
                .order_by(Todo.priority.desc(), Todo.due_date.asc(), Todo.id.desc())
                .limit(20)
            )
        ).all()
        projects = (
            await db.scalars(
                select(Project)
                .where(Project.status == "active")
                .order_by(Project.updated_at.desc())
                .limit(8)
            )
        ).all()
        learnings = (
            await db.scalars(
                select(LearningItem)
                .where(LearningItem.status != "mastered")
                .order_by(LearningItem.updated_at.desc())
                .limit(6)
            )
        ).all()
        notes = (
            await db.scalars(select(Note).order_by(Note.updated_at.desc()).limit(5))
        ).all()
        coding_tasks = (
            await db.scalars(select(CodingTask).order_by(CodingTask.updated_at.desc()).limit(5))
        ).all()
        latest_digest = await db.scalar(
            select(Digest).order_by(Digest.created_at.desc()).limit(1)
        )

    lines: list[str] = ["### 工作台实时概览"]

    lines.append(f"\n**未完成待办（共 {len(pending_todos)} 条）**")
    if pending_todos:
        for t in pending_todos[:6]:
            prio = _PRIORITY_LABEL.get(t.priority, "中")
            due = f"，截止 {t.due_date.strftime('%Y-%m-%d')}" if t.due_date else ""
            lines.append(f"- #{t.id} [{prio}] {t.title}{due}")
    else:
        lines.append("- 当前无未完成待办")

    lines.append(f"\n**活跃项目（{len(projects)} 个）**")
    if projects:
        for p in projects:
            repo = f"（仓库：{p.repo_path}）" if p.repo_path else ""
            lines.append(f"- #{p.id} {p.name} — 进度 {p.progress}%{repo}")
    else:
        lines.append("- 暂无活跃项目")

    lines.append(f"\n**学习空间进行中（{len(learnings)} 项）**")
    if learnings:
        for item in learnings:
            lines.append(f"- #{item.id} 《{item.title}》掌握度 {item.mastery}%（{item.status}）")
    else:
        lines.append("- 暂无进行中的学习条目")

    lines.append("\n**最近更新笔记**")
    if notes:
        for n in notes:
            tags = f" [{', '.join(n.tags)}]" if n.tags else ""
            lines.append(f"- #{n.id} 《{n.title}》{tags}")
    else:
        lines.append("- 暂无笔记")

    lines.append("\n**最近编程任务**")
    if coding_tasks:
        for ct in coding_tasks:
            lines.append(f"- #{ct.id} [{ct.status}] {ct.title}")
    else:
        lines.append("- 暂无编程任务")

    if latest_digest:
        lines.append(f"\n**最新复盘**：《{latest_digest.title}》")

    return "\n".join(lines)


# ---------- 待办读写 ----------


@tool
async def list_todos(status: str = "pending", limit: int = 20) -> str:
    """查询待办列表。status 可选：pending（未完成，默认）/ done（已完成）/ all（全部）。
    按未完成优先、高优先级优先、截止时间升序排列。"""
    st = (status or "pending").strip().lower()
    cap = max(1, min(int(limit), 50))
    async with SessionLocal() as db:
        stmt = select(Todo)
        if st == "pending":
            stmt = stmt.where(Todo.done.is_(False))
        elif st == "done":
            stmt = stmt.where(Todo.done.is_(True))
        stmt = stmt.order_by(Todo.done.asc(), Todo.priority.desc(), Todo.due_date.asc(), Todo.id.desc()).limit(cap)
        rows = (await db.scalars(stmt)).all()

    if not rows:
        label = {"pending": "未完成待办", "done": "已完成待办"}.get(st, "待办")
        return f"当前没有{label}。"

    lines = []
    for t in rows:
        mark = "x" if t.done else " "
        prio = _PRIORITY_LABEL.get(t.priority, "中")
        due = f" | 截止 {t.due_date.strftime('%Y-%m-%d %H:%M')}" if t.due_date else ""
        notes = f" | 备注：{t.notes[:80]}" if t.notes else ""
        lines.append(f"- [{mark}] #{t.id} [{prio}] {t.title}{due}{notes}")
    return "\n".join(lines)


@tool
async def complete_todo(todo_id: int, done: bool = True) -> str:
    """将指定 ID 的待办标记为已完成（done=True）或重新打开（done=False）。"""
    async with SessionLocal() as db:
        todo = await db.get(Todo, int(todo_id))
        if todo is None:
            return f"未找到待办 #{todo_id}。"
        todo.done = bool(done)
        todo.done_at = datetime.now(timezone.utc) if todo.done else None
        await db.commit()
        title = todo.title
    action = "已完成" if done else "已重新打开"
    return f"待办 #{todo_id}「{title}」{action}。"


# ---------- 笔记列表检索 ----------


@tool
async def list_notes(query: str = "", tag: str = "", limit: int = 15) -> str:
    """列出最近的笔记，支持按关键词（标题或正文）或标签筛选。
    适合回答「我最近记了什么笔记」「查一下带某个标签的笔记」；语义问答仍优先用 search_knowledge。"""
    cap = max(1, min(int(limit), 30))
    async with SessionLocal() as db:
        rows = (
            await db.scalars(
                select(Note).order_by(Note.pinned.desc(), Note.updated_at.desc()).limit(100)
            )
        ).all()

    q = (query or "").strip().lower()
    t = (tag or "").strip().lower()
    filtered = []
    for n in rows:
        if q and q not in (n.title or "").lower() and q not in (n.content_md or "").lower():
            continue
        if t and not any(t == str(nt).lower() for nt in (n.tags or [])):
            continue
        filtered.append(n)
        if len(filtered) >= cap:
            break

    if not filtered:
        return "没有找到符合条件的笔记。"

    lines = []
    for n in filtered:
        pin = "📌 " if n.pinned else ""
        tags = f" [{', '.join(n.tags)}]" if n.tags else ""
        snippet = re.sub(r"\s+", " ", (n.content_md or "").strip())[:100]
        lines.append(f"- {pin}#{n.id} 《{n.title}》{tags}\n  摘要：{snippet or '（空）'}")
    return "\n".join(lines)


# ---------- 项目看板 ----------


@tool
async def list_projects(include_tasks: bool = True, status: str = "active") -> str:
    """查询项目看板列表及其下属任务。status 可选：active（默认）/ paused / completed / archived / all。"""
    st = (status or "active").strip().lower()
    async with SessionLocal() as db:
        stmt = select(Project)
        if st != "all":
            stmt = stmt.where(Project.status == st)
        projects = (await db.scalars(stmt.order_by(Project.updated_at.desc()).limit(20))).all()
        if not projects:
            return f"暂无状态为 {st} 的项目。"

        tasks_by_proj: dict[int, list[ProjectTask]] = {}
        if include_tasks:
            proj_ids = [p.id for p in projects]
            all_tasks = (
                await db.scalars(
                    select(ProjectTask)
                    .where(ProjectTask.project_id.in_(proj_ids))
                    .order_by(ProjectTask.priority.desc(), ProjectTask.id.desc())
                )
            ).all()
            for tk in all_tasks:
                tasks_by_proj.setdefault(tk.project_id, []).append(tk)

    lines = []
    for p in projects:
        repo = f" | 仓库：{p.repo_path}" if p.repo_path else ""
        lines.append(f"### 项目 #{p.id}：{p.name}（{p.status}，进度 {p.progress}%{repo}）")
        if p.description:
            lines.append(f"说明：{p.description[:160]}")
        if include_tasks:
            tks = tasks_by_proj.get(p.id, [])
            if not tks:
                lines.append("- （暂无任务）")
            else:
                for tk in tks[:15]:
                    st_lbl = _TASK_STATUS_LABEL.get(tk.status, tk.status)
                    prio = _PRIORITY_LABEL.get(tk.priority, "中")
                    lines.append(
                        f"- 任务 #{tk.id} [{st_lbl}][{prio}][@{tk.assignee}] {tk.title}"
                    )
    return "\n".join(lines)


@tool
async def create_project_task(
    project_id: int,
    title: str,
    description: str = "",
    status: str = "backlog",
    priority: int = 1,
    assignee: str = "me",
) -> str:
    """在指定项目下创建一条看板任务并自动重算项目进度。
    status 可选：backlog / in_progress / review / done；
    priority：0 低 / 1 中 / 2 高；
    assignee：me / bot / coding_agent / media_agent。"""
    st = status if status in _VALID_TASK_STATUSES else "backlog"
    prio = max(0, min(int(priority), 2))
    who = assignee if assignee in _VALID_ASSIGNEES else "me"

    async with SessionLocal() as db:
        proj = await db.get(Project, int(project_id))
        if proj is None:
            return f"未找到项目 #{project_id}，请先用 list_projects 查看项目列表。"
        task = ProjectTask(
            project_id=proj.id,
            title=title.strip()[:300] or "未命名任务",
            description=description or "",
            status=st,
            priority=prio,
            assignee=who,
        )
        db.add(task)
        await db.flush()
        progress = await _recompute_project_progress(db, proj.id)
        await db.commit()
        proj_name = proj.name
        task_id = task.id
        task_title = task.title

    return (
        f"已在项目 #{project_id}「{proj_name}」创建任务 #{task_id}「{task_title}」"
        f"（状态：{_TASK_STATUS_LABEL[st]}，优先级：{_PRIORITY_LABEL[prio]}，负责人：{who}，当前项目进度：{progress}%）。"
    )


@tool
async def update_project_task_status(task_id: int, status: str) -> str:
    """更新项目看板任务的状态（backlog / in_progress / review / done），并自动重算项目进度。"""
    st = (status or "").strip().lower()
    if st not in _VALID_TASK_STATUSES:
        return f"无效的状态「{status}」，可选值：{', '.join(_VALID_TASK_STATUSES)}。"

    async with SessionLocal() as db:
        task = await db.get(ProjectTask, int(task_id))
        if task is None:
            return f"未找到看板任务 #{task_id}。"
        task.status = st
        await db.flush()
        progress = await _recompute_project_progress(db, task.project_id)
        await db.commit()
        title = task.title
        pid = task.project_id

    return f"看板任务 #{task_id}「{title}」已更新为「{_TASK_STATUS_LABEL[st]}」（项目 #{pid} 进度：{progress}%）。"


# ---------- 学习空间 ----------


@tool
async def list_learning_items(status: str = "", limit: int = 15) -> str:
    """查看学习空间的主题/资料列表、掌握度与未掌握的闪卡预览。
    status 可选：queued / learning / mastered / 留空查全部。"""
    st = (status or "").strip().lower()
    cap = max(1, min(int(limit), 30))
    async with SessionLocal() as db:
        stmt = select(LearningItem)
        if st in ("queued", "learning", "mastered"):
            stmt = stmt.where(LearningItem.status == st)
        rows = (await db.scalars(stmt.order_by(LearningItem.updated_at.desc()).limit(cap))).all()

    if not rows:
        return "学习空间目前没有符合条件的条目。"

    lines = []
    for item in rows:
        try:
            cards = json.loads(item.flashcards_json or "[]")
        except Exception:
            cards = []
        unmastered = [c for c in cards if isinstance(c, dict) and not c.get("mastered")]
        url_part = f" | 链接：{item.source_url}" if item.source_url else ""
        lines.append(
            f"- #{item.id} 《{item.title}》[{item.status}] 掌握度 {item.mastery}% "
            f"（待复习闪卡 {len(unmastered)}/{len(cards)}）{url_part}"
        )
    return "\n".join(lines)


def _parse_learning_json(text: str) -> dict | None:
    if not text:
        return None
    m = re.search(r"```(?:json)?\s*(\{.*?\})\s*```", text, re.S)
    candidate = m.group(1) if m else text
    try:
        return json.loads(candidate)
    except Exception:
        start = candidate.find("{")
        end = candidate.rfind("}")
        if start != -1 and end > start:
            try:
                return json.loads(candidate[start : end + 1])
            except Exception:
                return None
    return None


@tool
async def create_learning_item(topic_or_url: str, source_type: str = "topic") -> str:
    """把一个新主题或网页链接加入「学习空间」，并自动生成学习提纲与自测闪卡。
    当用户说「我想系统学 XXX / 把这个链接加到学习空间」时调用。"""
    raw = (topic_or_url or "").strip()
    if not raw:
        return "学习主题或链接不能为空。"

    is_url = raw.startswith(("http://", "https://"))
    source_url = raw if is_url else ""
    stype = "url" if is_url else (source_type if source_type in ("topic", "url", "article", "video") else "topic")

    prompt = (
        f"请为用户拆解以下学习目标并严格返回 JSON（不要输出多余解释）：\n"
        f"目标：{raw}\n"
        f"JSON 格式：\n"
        '{"title":"精炼标题","tags":["标签1","标签2"],'
        '"summary_md":"结构化 Markdown 学习指南（核心概念、3-5步学习路线、实践建议）",'
        '"flashcards":[{"q":"自测题1","a":"答案1"},{"q":"自测题2","a":"答案2"},{"q":"自测题3","a":"答案3"}]}'
    )
    ai_raw = await complete_text(
        system_prompt="你是 Kora 学习空间导师，擅长把主题拆解为学习路线和自测闪卡。务必输出合法 JSON。",
        user_prompt=prompt,
        temperature=0.35,
    )
    parsed = _parse_learning_json(ai_raw or "")

    if parsed:
        title = str(parsed.get("title") or raw)[:240]
        summary_md = str(parsed.get("summary_md") or "")
        tags = [str(t) for t in (parsed.get("tags") or [])][:6]
        cards = [
            {"q": str(c.get("q", "")).strip(), "a": str(c.get("a", "")).strip(), "mastered": False}
            for c in (parsed.get("flashcards") or [])
            if isinstance(c, dict) and c.get("q") and c.get("a")
        ]
    else:
        title = raw[:240]
        tags = ["待学习", "URL" if is_url else "新主题"]
        summary_md = f"# {title}\n\n## 学习路线\n1. 建立核心概念框架\n2. 跑通最小实践案例\n3. 通过闪卡完成自测复盘"
        cards = [
            {"q": f"「{title}」核心解决什么问题？", "a": "用一句话归纳其核心价值与适用场景。", "mastered": False},
            {"q": f"「{title}」最关键的 3 个概念是什么？", "a": "列举并说明它们之间的关系。", "mastered": False},
        ]

    async with SessionLocal() as db:
        item = LearningItem(
            title=title,
            source_url=source_url,
            source_type=stype,
            status="learning",
            mastery=0,
            summary_md=summary_md,
            flashcards_json=json.dumps(cards, ensure_ascii=False),
            tags_json=json.dumps(tags, ensure_ascii=False),
        )
        db.add(item)
        await db.commit()
        await db.refresh(item)
        item_id = item.id

    return f"已加入学习空间 #{item_id}《{title}》（生成了 {len(cards)} 张自测闪卡，标签：{', '.join(tags) or '无'}）。"


# ---------- 复盘摘要 ----------


@tool
async def list_digests(limit: int = 5) -> str:
    """查看最近几期每日/每周复盘摘要，了解近期总结与行动建议。"""
    cap = max(1, min(int(limit), 15))
    async with SessionLocal() as db:
        rows = (
            await db.scalars(select(Digest).order_by(Digest.created_at.desc()).limit(cap))
        ).all()

    if not rows:
        return "暂无复盘记录。"

    blocks = []
    for d in rows:
        snippet = (d.summary_md or "").strip()
        if len(snippet) > 400:
            snippet = snippet[:400] + "…"
        blocks.append(f"### #{d.id} {d.title}（{d.kind}）\n{snippet}")
    return "\n\n".join(blocks)


# ---------- 云端编程 Agent ----------


@tool
async def list_coding_tasks(limit: int = 10) -> str:
    """查看云端编程 Agent 的历史与当前任务列表（状态、仓库路径、标题、指令摘要）。"""
    cap = max(1, min(int(limit), 25))
    async with SessionLocal() as db:
        rows = (
            await db.scalars(select(CodingTask).order_by(CodingTask.updated_at.desc()).limit(cap))
        ).all()

    if not rows:
        return "暂无云端编程任务。"

    lines = []
    for ct in rows:
        ws = f" | 仓库：{ct.workspace_path}" if ct.workspace_path else ""
        pid = f" | 项目 #{ct.project_id}" if ct.project_id else ""
        lines.append(f"- #{ct.id} [{ct.status}] {ct.title}{pid}{ws}")
    return "\n".join(lines)


@tool
async def create_coding_task(
    title: str,
    instruction: str,
    project_id: int = 0,
    workspace_path: str = "",
) -> str:
    """向云端编程 Agent 队列派发一条新的开发任务。
    可传 project_id 关联已有项目（若未填 workspace_path 会自动继承项目的 repo_path）。"""
    clean_title = (title or "").strip()[:240]
    clean_inst = (instruction or "").strip()
    if not clean_title or not clean_inst:
        return "任务标题和开发指令均不能为空。"

    ws = (workspace_path or "").strip()[:500]
    pid: int | None = int(project_id) if project_id and int(project_id) > 0 else None

    async with SessionLocal() as db:
        if pid is not None:
            proj = await db.get(Project, pid)
            if proj is None:
                return f"未找到项目 #{pid}，编程任务未创建。"
            if not ws and proj.repo_path:
                ws = proj.repo_path

        task = CodingTask(
            project_id=pid,
            workspace_path=ws,
            title=clean_title,
            instruction=clean_inst,
            status="queued",
        )
        db.add(task)
        await db.commit()
        await db.refresh(task)
        tid = task.id

    ws_text = f"，仓库：{ws}" if ws else ""
    return f"已派发编程任务 #{tid}「{clean_title}」（状态：queued{ws_text}），可在「云端编程」页启动执行与审查 Diff。"


WORKBENCH_TOOLS = [
    get_workbench_overview,
    list_todos,
    complete_todo,
    list_notes,
    list_projects,
    create_project_task,
    update_project_task_status,
    list_learning_items,
    create_learning_item,
    list_digests,
    list_coding_tasks,
    create_coding_task,
]
