import asyncio
import json
import os
import re
import shutil
from datetime import datetime
from pathlib import Path

import httpx
from fastapi import APIRouter, Depends, HTTPException, Query, status
from pydantic import BaseModel, Field
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.deps import get_current_user, get_db
from app.db.session import SessionLocal
from app.models.coding_task import CodingTask
from app.models.project import Project
from app.services import runtime_config
from app.services.llm_helper import build_chat_model, complete_text

router = APIRouter(prefix="/coding", tags=["coding"])

IGNORE_DIRS = {".git", "node_modules", ".venv", "__pycache__", "dist", "build", ".next", ".pytest_cache"}
STORAGE_DIR = Path(__file__).resolve().parents[2] / "storage"
STORAGE_DIR.mkdir(parents=True, exist_ok=True)
INTEGRATIONS_FILE = STORAGE_DIR / "integrations.json"


def _workspaces_root() -> Path:
    env_dir = os.environ.get("KORA_WORKSPACES_DIR", "").strip()
    if env_dir:
        p = Path(env_dir)
    elif Path("/workspaces").exists():
        p = Path("/workspaces")
    else:
        p = STORAGE_DIR / "workspaces"
    p.mkdir(parents=True, exist_ok=True)
    return p


def _find_claude() -> str | None:
    found = shutil.which("claude")
    if found:
        return found
    for candidate in ("/usr/local/bin/claude", "/usr/bin/claude"):
        if Path(candidate).is_file():
            return candidate
    return None


def _load_integrations() -> dict:
    if not INTEGRATIONS_FILE.is_file():
        return {}
    try:
        return json.loads(INTEGRATIONS_FILE.read_text(encoding="utf-8"))
    except Exception:
        return {}


def _save_integrations(data: dict) -> None:
    INTEGRATIONS_FILE.parent.mkdir(parents=True, exist_ok=True)
    INTEGRATIONS_FILE.write_text(json.dumps(data, ensure_ascii=False, indent=2), encoding="utf-8")


def _github_token() -> str:
    return (
        _load_integrations().get("github_token")
        or os.environ.get("GITHUB_TOKEN", "")
        or ""
    ).strip()


def _claude_cfg() -> dict[str, str]:
    """读取编码 Agent 模型配置：优先独立配置，留空则自动复用系统设置（完整支持 3 种协议）。"""
    cfg = _load_integrations()
    protocol = (cfg.get("claude_protocol") or "").strip()
    base_url = (cfg.get("claude_base_url") or os.environ.get("ANTHROPIC_BASE_URL", "")).strip()
    api_key = (cfg.get("claude_api_key") or os.environ.get("ANTHROPIC_AUTH_TOKEN", "")).strip()
    model = (cfg.get("claude_model") or os.environ.get("ANTHROPIC_MODEL", "")).strip()

    if not api_key and runtime_config.chat_configured():
        rc = runtime_config.chat()
        protocol = protocol or rc.protocol
        base_url = base_url or rc.base_url
        api_key = rc.api_key
        model = model or rc.model

    if protocol not in ("openai", "openai_responses", "anthropic"):
        protocol = "anthropic" if "anthropic" in base_url.lower() else "openai"

    return {
        "protocol": protocol,
        "base_url": base_url,
        "api_key": api_key,
        "model": model,
    }


class ProposedFile(BaseModel):
    path: str
    summary: str = ""
    content: str


class CodingTaskIn(BaseModel):
    project_id: int | None = None
    workspace_path: str = Field(min_length=1, max_length=500)
    title: str = Field(min_length=1, max_length=240)
    instruction: str = Field(min_length=1, max_length=4000)


class ClaudeConfigIn(BaseModel):
    protocol: str = Field(default="anthropic", pattern="^(openai|openai_responses|anthropic)$")
    base_url: str = Field(min_length=1, max_length=400)
    api_key: str = Field(default="", max_length=400)  # 留空保留旧密钥
    model: str = Field(min_length=1, max_length=120)


class ClaudeRunIn(BaseModel):
    project_id: int | None = None
    workspace_path: str = ""
    repo_full_name: str = ""  # 例如 emo-xiaoyu/own
    title: str = Field(min_length=1, max_length=240)
    instruction: str = Field(min_length=1, max_length=4000)
    auto_pr: bool = True


class GitHubConfigIn(BaseModel):
    token: str = Field(min_length=1, max_length=300)


class GitHubCloneIn(BaseModel):
    full_name: str = Field(min_length=3, max_length=200)  # owner/repo
    create_project: bool = True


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


async def _run_proc(
    cmd: list[str],
    cwd: Path,
    timeout: int = 120,
    env: dict[str, str] | None = None,
) -> tuple[int, str, str]:
    proc = await asyncio.create_subprocess_exec(
        *cmd,
        cwd=str(cwd),
        env=env,
        stdout=asyncio.subprocess.PIPE,
        stderr=asyncio.subprocess.PIPE,
    )
    stdout, stderr = await asyncio.wait_for(proc.communicate(), timeout=timeout)
    return (
        proc.returncode or 0,
        stdout.decode("utf-8", errors="replace"),
        stderr.decode("utf-8", errors="replace"),
    )


async def _clone_or_pull_repo(full_name: str) -> Path:
    if not re.match(r"^[A-Za-z0-9_.-]+/[A-Za-z0-9_.-]+$", full_name):
        raise HTTPException(status_code=400, detail="GitHub 仓库格式必须为 owner/repo")
    git_bin = shutil.which("git")
    if not git_bin:
        raise HTTPException(status_code=503, detail="当前容器未安装 git")

    token = _github_token()
    repo_name = full_name.split("/")[-1]
    ws_root = _workspaces_root()
    target = ws_root / repo_name
    auth_url = (
        f"https://x-access-token:{token}@github.com/{full_name}.git"
        if token
        else f"https://github.com/{full_name}.git"
    )

    if (target / ".git").is_dir():
        await _run_proc([git_bin, "remote", "set-url", "origin", auth_url], cwd=target, timeout=30)
        code, _, err = await _run_proc([git_bin, "fetch", "origin"], cwd=target, timeout=90)
        if code != 0:
            raise HTTPException(status_code=502, detail=f"拉取仓库失败：{err[-300:]}")
    else:
        code, _, err = await _run_proc([git_bin, "clone", auth_url, str(target)], cwd=ws_root, timeout=180)
        if code != 0:
            raise HTTPException(status_code=502, detail=f"克隆仓库失败：{err[-300:]}")

    return target


# ==================== 能力探测 & 国产大模型 / GitHub 配置 ====================

@router.get("/capabilities")
async def coding_capabilities(_user=Depends(get_current_user)):
    claude_bin = _find_claude()
    git_bin = shutil.which("git")
    claude_version = ""
    if claude_bin:
        try:
            code, out, _ = await _run_proc([claude_bin, "--version"], cwd=_workspaces_root(), timeout=10)
            if code == 0:
                claude_version = out.strip().splitlines()[0]
        except Exception:
            claude_version = "installed"

    cfg = _load_integrations()
    cc = _claude_cfg()
    return {
        "claude_available": bool(claude_bin),
        "claude_path": claude_bin or "",
        "claude_version": claude_version,
        "claude_configured": bool(cc["api_key"] and cc["model"]),
        "claude_protocol": cc["protocol"],
        "claude_base_url": cc["base_url"],
        "claude_model": cc["model"],
        "git_available": bool(git_bin),
        "github_configured": bool(_github_token()),
        "github_username": cfg.get("github_username", ""),
        "workspaces_root": str(_workspaces_root()),
    }


@router.post("/claude/config")
async def save_claude_config(
    body: ClaudeConfigIn,
    _user=Depends(get_current_user),
):
    cfg = _load_integrations()
    api_key = body.api_key.strip() or cfg.get("claude_api_key", "")
    if not api_key and runtime_config.chat_configured():
        api_key = runtime_config.chat().api_key
    if not api_key:
        raise HTTPException(status_code=400, detail="请填写大模型的 API Key")
    cfg["claude_protocol"] = body.protocol
    cfg["claude_base_url"] = body.base_url.strip().rstrip("/")
    cfg["claude_api_key"] = api_key
    cfg["claude_model"] = body.model.strip()
    _save_integrations(cfg)
    return {
        "claude_configured": True,
        "claude_protocol": cfg["claude_protocol"],
        "claude_base_url": cfg["claude_base_url"],
        "claude_model": cfg["claude_model"],
    }


@router.post("/github/config")
async def save_github_config(
    body: GitHubConfigIn,
    _user=Depends(get_current_user),
):
    token = body.token.strip()
    async with httpx.AsyncClient(timeout=15.0) as client:
        resp = await client.get(
            "https://api.github.com/user",
            headers={
                "Authorization": f"Bearer {token}",
                "Accept": "application/vnd.github+json",
            },
        )
        if resp.status_code != 200:
            raise HTTPException(status_code=400, detail="GitHub Token 校验失败，请确认 PAT 权限包含 repo")
        user_data = resp.json()

    cfg = _load_integrations()
    cfg["github_token"] = token
    cfg["github_username"] = user_data.get("login", "")
    _save_integrations(cfg)
    return {
        "github_configured": True,
        "github_username": cfg["github_username"],
    }


@router.get("/github/repos")
async def list_github_repos(_user=Depends(get_current_user)):
    token = _github_token()
    if not token:
        raise HTTPException(status_code=400, detail="请先配置 GitHub Token")

    async with httpx.AsyncClient(timeout=20.0) as client:
        resp = await client.get(
            "https://api.github.com/user/repos?sort=updated&per_page=40&affiliation=owner,collaborator",
            headers={
                "Authorization": f"Bearer {token}",
                "Accept": "application/vnd.github+json",
            },
        )
        if resp.status_code != 200:
            raise HTTPException(status_code=502, detail=f"获取 GitHub 仓库失败：{resp.text[:200]}")
        repos = resp.json()

    ws_root = _workspaces_root()
    out = []
    for r in repos:
        local_dir = ws_root / r["name"]
        out.append(
            {
                "full_name": r["full_name"],
                "name": r["name"],
                "private": bool(r.get("private")),
                "default_branch": r.get("default_branch", "main"),
                "description": r.get("description") or "",
                "html_url": r.get("html_url", ""),
                "cloned": (local_dir / ".git").is_dir(),
                "local_path": str(local_dir),
            }
        )
    return out


@router.post("/github/clone")
async def clone_github_repo(
    body: GitHubCloneIn,
    db: AsyncSession = Depends(get_db),
    _user=Depends(get_current_user),
):
    target = await _clone_or_pull_repo(body.full_name.strip())
    project_id = None
    if body.create_project:
        existing = (
            await db.scalars(select(Project).where(Project.repo_path == str(target)))
        ).first()
        if existing:
            project_id = existing.id
        else:
            proj = Project(
                name=body.full_name.strip(),
                description=f"GitHub 仓库直连：{body.full_name.strip()}",
                repo_path=str(target),
                color="#0ea5e9",
            )
            db.add(proj)
            await db.commit()
            await db.refresh(proj)
            project_id = proj.id

    return {
        "full_name": body.full_name.strip(),
        "local_path": str(target),
        "project_id": project_id,
    }


# ==================== 云端 Claude Code (国产大模型直连) 调度引擎 ====================

async def _run_openai_coding_agent(
    workspace: Path,
    instruction: str,
    cc: dict[str, str],
    log,
) -> tuple[int, str, str]:
    """当协议为 OpenAI Chat Completions 或 OpenAI Responses 时，使用多步工具 Agent 自主读写代码。"""
    from deepagents import create_deep_agent
    from langchain_core.messages import HumanMessage
    from langchain_core.tools import tool

    root = workspace.resolve()

    def _safe_target(rel_path: str) -> Path:
        clean = rel_path.lstrip("/\\")
        if not clean or ".." in Path(clean).parts:
            raise ValueError(f"非法路径：{rel_path}")
        target = (root / clean).resolve()
        if root not in target.parents and target != root:
            raise ValueError(f"越界路径：{rel_path}")
        return target

    @tool
    def list_files(subdir: str = "") -> str:
        """列出项目目录文件列表（自动跳过 .git / node_modules / .venv）。"""
        base = _safe_target(subdir) if subdir.strip() else root
        return "\n".join(_scan_tree(base, max_entries=100)) or "（空目录）"

    @tool
    def read_file(path: str) -> str:
        """读取项目内指定相对路径的文本文件内容。"""
        p = _safe_target(path)
        if not p.is_file():
            return f"文件不存在：{path}"
        return p.read_text(encoding="utf-8", errors="replace")[:12000]

    @tool
    def write_file(path: str, content: str) -> str:
        """创建或覆写项目内指定相对路径的文件。"""
        p = _safe_target(path)
        p.parent.mkdir(parents=True, exist_ok=True)
        p.write_text(content, encoding="utf-8")
        log(f"写入文件：{path} ({len(content)} 字符)")
        return f"已写入 {path}"

    @tool
    async def run_check(command: str) -> str:
        """在项目根目录执行安全校验命令（git status / git diff / python / node）。"""
        allowed = ("git status", "git diff", "python", "pytest", "node ", "npm run ")
        if not any(command.strip().startswith(a) for a in allowed):
            return f"拒绝执行非白名单命令：{command}"
        proc = await asyncio.create_subprocess_shell(
            command,
            cwd=str(root),
            stdout=asyncio.subprocess.PIPE,
            stderr=asyncio.subprocess.PIPE,
        )
        out, err = await asyncio.wait_for(proc.communicate(), timeout=60)
        return f"[exit {proc.returncode}]\n{out.decode('utf-8', errors='replace')[-2000:]}\n{err.decode('utf-8', errors='replace')[-1000:]}"

    llm = build_chat_model(
        cc["protocol"],
        cc["base_url"],
        cc["api_key"],
        cc["model"],
        temperature=0.2,
        streaming=False,
    )
    agent = create_deep_agent(
        model=llm,
        tools=[list_files, read_file, write_file, run_check],
        system_prompt=(
            "你是 Kora 云端自主编码 Agent。请先用 list_files 和 read_file 了解项目结构，再用 write_file 精确修改或新建文件，"
            "最后简洁总结你修改了哪些文件及原因。务必使用中文回复。"
        ),
    )
    log(f"启动云端多步工具 Agent（协议：{cc['protocol']}，模型：{cc['model']}）…")
    res = await agent.ainvoke({"messages": [HumanMessage(content=instruction)]})
    msgs = res.get("messages") or []
    final_text = ""
    if msgs:
        last = msgs[-1]
        content = getattr(last, "content", "")
        if isinstance(content, str):
            final_text = content
        elif isinstance(content, list):
            final_text = "\n".join(
                str(x.get("text") or "") for x in content if isinstance(x, dict) and x.get("text")
            )
    return 0, final_text or "已完成代码修改。", ""


async def _execute_claude_background(
    task_id: int,
    workspace: Path,
    repo_full_name: str,
    title: str,
    instruction: str,
    auto_pr: bool,
):
    claude_bin = _find_claude()
    git_bin = shutil.which("git")
    cc = _claude_cfg()
    logs: list[str] = []

    def log(msg: str):
        logs.append(f"[{datetime.now().strftime('%H:%M:%S')}] {msg}")

    status_final = "done"
    plan_md = ""
    engine_label = f"Claude Code ({cc['model']})" if cc["protocol"] == "anthropic" else f"Kora Agent ({cc['model']} · {cc['protocol']})"

    try:
        branch_name = f"kora/task-{task_id}"
        default_branch = "main"

        if git_bin and (workspace / ".git").is_dir():
            await _run_proc([git_bin, "config", "user.name", "Kora Bot"], cwd=workspace)
            await _run_proc([git_bin, "config", "user.email", "kora@bot.local"], cwd=workspace)
            code, sym, _ = await _run_proc([git_bin, "symbolic-ref", "refs/remotes/origin/HEAD"], cwd=workspace)
            if code == 0 and sym.strip():
                default_branch = sym.strip().split("/")[-1]
            await _run_proc([git_bin, "checkout", "-B", branch_name], cwd=workspace)
            log(f"已切换至开发分支 {branch_name}（基线：{default_branch}）")

        if cc["protocol"] == "anthropic" and claude_bin:
            env = os.environ.copy()
            env["ANTHROPIC_BASE_URL"] = cc["base_url"]
            env["ANTHROPIC_AUTH_TOKEN"] = cc["api_key"]
            env["ANTHROPIC_API_KEY"] = cc["api_key"]
            env["ANTHROPIC_MODEL"] = cc["model"]
            env["ANTHROPIC_SMALL_FAST_MODEL"] = cc["model"]
            env["CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC"] = "1"
            env["DISABLE_TELEMETRY"] = "1"
            env["DISABLE_AUTOUPDATER"] = "1"

            log(f"启动云端 Claude Code ({cc['model']} @ {cc['base_url']})…")
            code, stdout, stderr = await _run_proc(
                [
                    claude_bin,
                    "-p",
                    instruction,
                    "--dangerously-skip-permissions",
                    "--output-format",
                    "text",
                    "--model",
                    cc["model"],
                ],
                cwd=workspace,
                timeout=600,
                env=env,
            )
        else:
            code, stdout, stderr = await _run_openai_coding_agent(workspace, instruction, cc, log)

        if stdout.strip():
            log("执行输出：\n" + stdout.strip()[-3500:])
        if stderr.strip():
            log("stderr：\n" + stderr.strip()[-1500:])

        if code != 0:
            status_final = "failed"
            plan_md = (
                f"## ❌ {engine_label} 执行失败（退出码 {code}）\n\n"
                f"请检查接口协议（`{cc['protocol']}`）、地址（`{cc['base_url']}`）、API Key 与模型名（`{cc['model']}`）是否正确。\n\n"
                f"```\n{(stderr or stdout)[-2000:]}\n```"
            )
        else:
            pr_url = ""
            changed_summary = ""
            if git_bin and (workspace / ".git").is_dir():
                _, st_out, _ = await _run_proc([git_bin, "status", "--short"], cwd=workspace)
                changed_summary = st_out.strip()
                if changed_summary and auto_pr:
                    log("检测到代码改动，正在自动 commit 并推送到 GitHub…")
                    await _run_proc([git_bin, "add", "-A"], cwd=workspace)
                    await _run_proc([git_bin, "commit", "-m", f"feat(kora): {title}"], cwd=workspace)
                    p_code, _, p_err = await _run_proc(
                        [git_bin, "push", "-u", "origin", branch_name], cwd=workspace, timeout=120
                    )
                    if p_code == 0:
                        log(f"已推送分支 {branch_name} 到 origin")
                        token = _github_token()
                        inferred_repo = repo_full_name
                        if not inferred_repo:
                            _, r_url, _ = await _run_proc([git_bin, "remote", "get-url", "origin"], cwd=workspace)
                            m = re.search(r"github\.com[:/]([^/]+/[^/.]+)", r_url)
                            if m:
                                inferred_repo = m.group(1)
                        if token and inferred_repo:
                            async with httpx.AsyncClient(timeout=20.0) as client:
                                pr_resp = await client.post(
                                    f"https://api.github.com/repos/{inferred_repo}/pulls",
                                    headers={
                                        "Authorization": f"Bearer {token}",
                                        "Accept": "application/vnd.github+json",
                                    },
                                    json={
                                        "title": f"[Kora] {title}",
                                        "head": branch_name,
                                        "base": default_branch,
                                        "body": (
                                            f"由 Kora 云端调度 **{engine_label}** 自动完成。\n\n"
                                            f"### 任务需求\n{instruction}\n\n"
                                            f"### 变更文件\n```\n{changed_summary}\n```"
                                        ),
                                    },
                                )
                                if pr_resp.status_code in (200, 201):
                                    pr_url = pr_resp.json().get("html_url", "")
                                    log(f"GitHub PR 已创建：{pr_url}")
                                else:
                                    log(f"创建 PR 返回 {pr_resp.status_code}：{pr_resp.text[:300]}")
                    else:
                        log(f"推送分支失败：{p_err[-400:]}")

            parts = [f"## ✅ {engine_label} 执行完成"]
            if pr_url:
                parts.append(f"\n🔗 **GitHub Pull Request**：[{pr_url}]({pr_url})\n")
            if changed_summary:
                parts.append(f"### 变更文件\n```\n{changed_summary}\n```")
            if stdout.strip():
                parts.append(f"### 执行摘要\n{stdout.strip()[-3000:]}")
            plan_md = "\n\n".join(parts)

    except Exception as e:
        status_final = "failed"
        log(f"异常终止：{e}")
        plan_md = f"## ❌ 执行异常\n\n`{e}`"

    async with SessionLocal() as db:
        row = await db.get(CodingTask, task_id)
        if row:
            row.status = status_final
            row.plan_md = plan_md
            row.command_log = "\n".join(logs)
            await db.commit()


@router.post("/claude/run", response_model=CodingTaskOut, status_code=status.HTTP_201_CREATED)
async def run_claude_task(
    body: ClaudeRunIn,
    db: AsyncSession = Depends(get_db),
    _user=Depends(get_current_user),
):
    cc = _claude_cfg()
    if not (cc["api_key"] and cc["model"]):
        raise HTTPException(
            status_code=400,
            detail="请先配置大模型接口协议、API Key 和模型名（或在「系统与 Bot」设置页配置）。",
        )
    if cc["protocol"] == "anthropic" and not _find_claude():
        raise HTTPException(status_code=503, detail="云端容器未检测到 Claude Code CLI (`claude`)")

    if body.repo_full_name.strip():
        ws = await _clone_or_pull_repo(body.repo_full_name.strip())
    elif body.workspace_path.strip():
        ws = _resolve_workspace(body.workspace_path.strip())
    else:
        raise HTTPException(status_code=400, detail="请指定 GitHub 仓库名或目录路径")

    task = CodingTask(
        project_id=body.project_id,
        workspace_path=str(ws),
        title=body.title.strip(),
        instruction=body.instruction.strip(),
        status="running",
        plan_md=f"> ⚡ 云端 Claude Code（模型：`{cc['model']}`）正在分析代码并自动修改，页面每 3 秒自动刷新…",
        proposed_files_json="[]",
        command_log=f"[{datetime.now().strftime('%H:%M:%S')}] 任务已入队，目标目录：{ws}",
    )
    db.add(task)
    await db.commit()
    await db.refresh(task)

    asyncio.create_task(
        _execute_claude_background(
            task.id,
            ws,
            body.repo_full_name.strip(),
            body.title.strip(),
            body.instruction.strip(),
            body.auto_pr,
        )
    )
    return _to_out(task)


# ==================== 原有工作区管理 & 补丁方案接口 ====================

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
        plan_md = f"## 编码任务方案：{body.title}\n\n### 需求拆解\n{body.instruction}"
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
