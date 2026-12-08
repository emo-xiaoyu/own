import asyncio
import json
import re
from datetime import datetime
from pathlib import Path

from fastapi import APIRouter, Depends, HTTPException, Query, status
from pydantic import BaseModel, Field
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.deps import get_current_user, get_db
from app.models.coding_task import CodingTask
from app.models.project import Project
from app.services.llm_helper import complete_text

router = APIRouter(prefix="/coding", tags=["coding"])

IGNORE_DIRS = {".git", "node_modules", ".venv", "__pycache__", "dist", "build", ".next", ".pytest_cache"}


class ProposedFile(BaseModel):
    path: str
    summary: str = ""
    content: str


class CodingTaskIn(BaseModel):
    project_id: int | None = None
    workspace_path: str = Field(min_length=1, max_length=500)
    title: str = Field(min_length=1, max_length=240)
    instruction: str = Field(min_length=1, max_length=4000)


class CodingTaskOut(BaseModel):
    id: int
    project_id: int | None
    workspace_path: str
    title: str
    instruction: str
    status: str
    plan_md: str
    proposed_files: list[ProposedFile]
    command_log: str
    created_at: datetime
    updated_at: datetime


class ExecCommandIn(BaseModel):
    workspace_path: str = Field(min_length=1, max_length=500)
    command: str = Field(min_length=1, max_length=300)


def _to_out(row: CodingTask) -> CodingTaskOut:
    try:
        files = [ProposedFile(**f) for f in json.loads(row.proposed_files_json or "[]")]
    except Exception:
        files = []
    return CodingTaskOut(
        id=row.id,
        project_id=row.project_id,
        workspace_path=row.workspace_path,
        title=row.title,
        instruction=row.instruction,
        status=row.status,
        plan_md=row.plan_md,
        proposed_files=files,
        command_log=row.command_log,
        created_at=row.created_at,
        updated_at=row.updated_at,
    )


def _resolve_workspace(raw_path: str) -> Path:
    p = Path(raw_path).expanduser().resolve()
    if not p.exists() or not p.is_dir():
        raise HTTPException(status_code=400, detail=f"目标项目目录不存在：{raw_path}")
    return p


def _scan_tree(root: Path, max_entries: int = 80) -> list[str]:
    entries: list[str] = []

    def walk(cur: Path, depth: int):
        if len(entries) >= max_entries or depth > 3:
            return
        try:
            children = sorted(cur.iterdir(), key=lambda x: (not x.is_dir(), x.name.lower()))
        except PermissionError:
            return
        for ch in children:
            if ch.name in IGNORE_DIRS or ch.name.startswith(".env"):
                continue
            rel = ch.relative_to(root).as_posix()
            entries.append(rel + ("/" if ch.is_dir() else ""))
            if ch.is_dir():
                walk(ch, depth + 1)
            if len(entries) >= max_entries:
                break

    walk(root, 0)
    return entries


def _read_key_context(root: Path) -> str:
    snippets: list[str] = []
    for name in ("README.md", "package.json", "pyproject.toml"):
        f = root / name
        if f.is_file():
            try:
                text = f.read_text(encoding="utf-8", errors="replace")[:1800]
                snippets.append(f"### {name}\n```\n{text}\n```")
            except Exception:
                pass
    return "\n\n".join(snippets)


def _parse_json_block(text: str) -> dict | None:
    if not text:
        return None
    m = re.search(r"```(?:json)?\s*(\{.*?\})\s*```", text, re.S)
    candidate = m.group(1) if m else text
    start = candidate.find("{")
    end = candidate.rfind("}")
    if start == -1 or end == -1 or end <= start:
        return None
    try:
        return json.loads(candidate[start : end + 1])
    except json.JSONDecodeError:
        return None


@router.get("/workspaces")
async def list_workspaces(
    db: AsyncSession = Depends(get_db),
    _user=Depends(get_current_user),
):
    projects = (await db.scalars(select(Project).order_by(Project.updated_at.desc()))).all()
    out = []
    for p in projects:
        if p.repo_path:
            exists = Path(p.repo_path).expanduser().is_dir()
            out.append(
                {
                    "project_id": p.id,
                    "name": p.name,
                    "repo_path": p.repo_path,
                    "exists": exists,
                    "color": p.color,
                }
            )
    return out


@router.get("/tree")
async def get_workspace_tree(
    path: str = Query(..., min_length=1),
    _user=Depends(get_current_user),
):
    root = _resolve_workspace(path)
    return {"workspace_path": str(root), "entries": _scan_tree(root, max_entries=120)}


@router.get("/tasks", response_model=list[CodingTaskOut])
async def list_coding_tasks(
    db: AsyncSession = Depends(get_db),
    _user=Depends(get_current_user),
):
    rows = (await db.scalars(select(CodingTask).order_by(CodingTask.created_at.desc()).limit(40))).all()
    return [_to_out(r) for r in rows]


@router.post("/tasks", response_model=CodingTaskOut, status_code=status.HTTP_201_CREATED)
async def create_coding_task(
    body: CodingTaskIn,
    db: AsyncSession = Depends(get_db),
    _user=Depends(get_current_user),
):
    ws = Path(body.workspace_path).expanduser()
    exists = ws.is_dir()
    tree_str = "\n".join(_scan_tree(ws.resolve(), max_entries=60)) if exists else "（目录尚未在当前主机挂载，按通用架构输出方案）"
    key_ctx = _read_key_context(ws.resolve()) if exists else ""

    prompt = (
        f"目标项目路径：{body.workspace_path}\n"
        f"任务标题：{body.title}\n"
        f"详细需求：{body.instruction}\n\n"
        f"## 项目目录结构\n```\n{tree_str}\n```\n\n"
        f"{key_ctx}\n\n"
        "请严格返回一个 JSON 对象，字段如下：\n"
        "{\n"
        '  "plan_md": "清晰的技术实现方案、改动步骤、验收命令（Markdown 格式）",\n'
        '  "proposed_files": [\n'
        '    {"path": "相对项目根目录的文件路径", "summary": "改动说明", "content": "该文件的完整代码内容（如需要新建或覆写）"}\n'
        "  ]\n"
        "}"
    )

    ai_raw = await complete_text(
        system_prompt="你是 Kora 独立项目写代码 Agent（资深全栈工程师）。请基于提供的项目结构，给出严谨可执行的代码改动方案与完整文件内容，严格输出 JSON。",
        user_prompt=prompt,
        temperature=0.25,
    )
    parsed = _parse_json_block(ai_raw or "")

    if parsed:
        plan_md = str(parsed.get("plan_md") or "")
        raw_files = parsed.get("proposed_files") or []
        files = [
            {
                "path": str(f.get("path", "")).strip(),
                "summary": str(f.get("summary", "")).strip(),
                "content": str(f.get("content", "")),
            }
            for f in raw_files
            if isinstance(f, dict) and f.get("path")
        ]
    else:
        plan_md = "\n".join(
            [
                f"## 编码任务方案：{body.title}",
                "",
                "> 提示：在「系统与 Bot」配置大模型 API Key 后，编码 Agent 会自动生成可直接一键写入的完整代码补丁。",
                "",
                "### 需求拆解",
                body.instruction,
                "",
                "### 目标工作区状态",
                f"- 路径：`{body.workspace_path}`（{'目录可读' if exists else '当前主机未检测到此目录'}）",
                "- 建议步骤：1) 检查 `git status` 2) 新建功能分支 3) 编写代码与测试 4) 运行构建校验。",
            ]
        )
        files = []

    task = CodingTask(
        project_id=body.project_id,
        workspace_path=body.workspace_path,
        title=body.title,
        instruction=body.instruction,
        status="done" if files else "queued",
        plan_md=plan_md,
        proposed_files_json=json.dumps(files, ensure_ascii=False),
        command_log="",
    )
    db.add(task)
    await db.commit()
    await db.refresh(task)
    return _to_out(task)


@router.post("/tasks/{task_id}/apply", response_model=CodingTaskOut)
async def apply_coding_task(
    task_id: int,
    db: AsyncSession = Depends(get_db),
    _user=Depends(get_current_user),
):
    task = await db.get(CodingTask, task_id)
    if not task:
        raise HTTPException(status_code=404, detail="编码任务不存在")
    root = _resolve_workspace(task.workspace_path)
    try:
        files = json.loads(task.proposed_files_json or "[]")
    except json.JSONDecodeError:
        files = []
    if not files:
        raise HTTPException(status_code=400, detail="当前任务没有可写入的文件补丁")

    applied: list[str] = []
    for f in files:
        rel = str(f.get("path") or "").lstrip("/\\")
        if not rel or ".." in Path(rel).parts:
            raise HTTPException(status_code=400, detail=f"拒绝越界路径：{rel}")
        target = (root / rel).resolve()
        if root not in target.parents and target != root:
            raise HTTPException(status_code=400, detail=f"拒绝越界写入：{rel}")
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_text(str(f.get("content") or ""), encoding="utf-8")
        applied.append(rel)

    task.status = "done"
    task.command_log = (task.command_log + "\n" if task.command_log else "") + (
        f"[{datetime.now().strftime('%H:%M:%S')}] 已写入 {len(applied)} 个文件：\n"
        + "\n".join(f"  ✓ {p}" for p in applied)
    )
    await db.commit()
    await db.refresh(task)
    return _to_out(task)


@router.post("/exec")
async def exec_workspace_command(
    body: ExecCommandIn,
    _user=Depends(get_current_user),
):
    root = _resolve_workspace(body.workspace_path)
    cmd = body.command.strip()
    allowed_prefixes = (
        "git status",
        "git diff",
        "git log",
        "git branch",
        "npm run ",
        "npx tsc",
        "pytest",
        "uv run pytest",
        "python --version",
        "node -v",
    )
    if not any(cmd.startswith(p) for p in allowed_prefixes):
        raise HTTPException(
            status_code=400,
            detail=f"为保障主机安全，仅允许执行开发校验类命令（{', '.join(allowed_prefixes)}）",
        )

    proc = await asyncio.create_subprocess_shell(
        cmd,
        cwd=str(root),
        stdout=asyncio.subprocess.PIPE,
        stderr=asyncio.subprocess.PIPE,
    )
    stdout, stderr = await asyncio.wait_for(proc.communicate(), timeout=60)
    return {
        "returncode": proc.returncode,
        "stdout": stdout.decode("utf-8", errors="replace")[-4000:],
        "stderr": stderr.decode("utf-8", errors="replace")[-2000:],
    }


@router.delete("/tasks/{task_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_coding_task(
    task_id: int,
    db: AsyncSession = Depends(get_db),
    _user=Depends(get_current_user),
):
    task = await db.get(CodingTask, task_id)
    if not task:
        raise HTTPException(status_code=404, detail="编码任务不存在")
    await db.delete(task)
    await db.commit()
