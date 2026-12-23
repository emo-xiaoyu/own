from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, Field
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.deps import get_current_user, get_db
from app.models.project import Project, ProjectTask

router = APIRouter(prefix="/projects", tags=["projects"])


class ProjectIn(BaseModel):
    name: str = Field(min_length=1, max_length=200)
    description: str = ""
    status: str = "active"
    repo_path: str = ""
    color: str = "#6366f1"


class ProjectUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=1, max_length=200)
    description: str | None = None
    status: str | None = None
    repo_path: str | None = None
    color: str | None = None


class ProjectOut(BaseModel):
    id: int
    name: str
    description: str
    status: str
    repo_path: str
    color: str
    progress: int
    task_count: int = 0
    done_count: int = 0
    created_at: datetime
    updated_at: datetime


class TaskIn(BaseModel):
    title: str = Field(min_length=1, max_length=300)
    description: str = ""
    status: str = "backlog"
    priority: int = Field(default=1, ge=0, le=2)
    assignee: str = "me"
    due_date: datetime | None = None


class TaskUpdate(BaseModel):
    title: str | None = Field(default=None, min_length=1, max_length=300)
    description: str | None = None
    status: str | None = None
    priority: int | None = Field(default=None, ge=0, le=2)
    assignee: str | None = None
    due_date: datetime | None = None


class TaskOut(BaseModel):
    id: int
    project_id: int
    title: str
    description: str
    status: str
    priority: int
    assignee: str
    due_date: datetime | None
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


async def _recompute_progress(db: AsyncSession, project_id: int) -> tuple[int, int, int]:
    total = await db.scalar(
        select(func.count()).select_from(ProjectTask).where(ProjectTask.project_id == project_id)
    ) or 0
    done = await db.scalar(
        select(func.count())
        .select_from(ProjectTask)
        .where(ProjectTask.project_id == project_id, ProjectTask.status == "done")
    ) or 0
    progress = round((done / total) * 100) if total else 0
    proj = await db.get(Project, project_id)
    if proj:
        proj.progress = progress
    return total, done, progress


async def _to_project_out(db: AsyncSession, proj: Project) -> ProjectOut:
    total = await db.scalar(
        select(func.count()).select_from(ProjectTask).where(ProjectTask.project_id == proj.id)
    ) or 0
    done = await db.scalar(
        select(func.count())
        .select_from(ProjectTask)
        .where(ProjectTask.project_id == proj.id, ProjectTask.status == "done")
    ) or 0
    return ProjectOut(
        id=proj.id,
        name=proj.name,
        description=proj.description,
        status=proj.status,
        repo_path=proj.repo_path,
        color=proj.color,
        progress=proj.progress,
        task_count=total,
        done_count=done,
        created_at=proj.created_at,
        updated_at=proj.updated_at,
    )


@router.get("", response_model=list[ProjectOut])
async def list_projects(
    db: AsyncSession = Depends(get_db),
    _user=Depends(get_current_user),
):
    rows = (await db.scalars(select(Project).order_by(Project.updated_at.desc()))).all()
    return [await _to_project_out(db, p) for p in rows]


@router.post("", response_model=ProjectOut, status_code=status.HTTP_201_CREATED)
async def create_project(
    body: ProjectIn,
    db: AsyncSession = Depends(get_db),
    _user=Depends(get_current_user),
):
    proj = Project(**body.model_dump())
    db.add(proj)
    await db.commit()
    await db.refresh(proj)
    return await _to_project_out(db, proj)


@router.patch("/{project_id}", response_model=ProjectOut)
async def update_project(
    project_id: int,
    body: ProjectUpdate,
    db: AsyncSession = Depends(get_db),
    _user=Depends(get_current_user),
):
    proj = await db.get(Project, project_id)
    if not proj:
        raise HTTPException(status_code=404, detail="项目不存在")
    for k, v in body.model_dump(exclude_none=True).items():
        setattr(proj, k, v)
    await db.commit()
    await db.refresh(proj)
    return await _to_project_out(db, proj)


@router.delete("/{project_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_project(
    project_id: int,
    db: AsyncSession = Depends(get_db),
    _user=Depends(get_current_user),
):
    proj = await db.get(Project, project_id)
    if not proj:
        raise HTTPException(status_code=404, detail="项目不存在")
    await db.delete(proj)
    await db.commit()


@router.get("/{project_id}/tasks", response_model=list[TaskOut])
async def list_tasks(
    project_id: int,
    db: AsyncSession = Depends(get_db),
    _user=Depends(get_current_user),
):
    rows = (
        await db.scalars(
            select(ProjectTask)
            .where(ProjectTask.project_id == project_id)
            .order_by(ProjectTask.priority.desc(), ProjectTask.updated_at.desc())
        )
    ).all()
    return list(rows)


@router.post("/{project_id}/tasks", response_model=TaskOut, status_code=status.HTTP_201_CREATED)
async def create_task(
    project_id: int,
    body: TaskIn,
    db: AsyncSession = Depends(get_db),
    _user=Depends(get_current_user),
):
    proj = await db.get(Project, project_id)
    if not proj:
        raise HTTPException(status_code=404, detail="项目不存在")
    task = ProjectTask(project_id=project_id, **body.model_dump())
    db.add(task)
    await db.flush()
    await _recompute_progress(db, project_id)
    await db.commit()
    await db.refresh(task)
    return task


@router.patch("/tasks/{task_id}", response_model=TaskOut)
async def update_task(
    task_id: int,
    body: TaskUpdate,
    db: AsyncSession = Depends(get_db),
    _user=Depends(get_current_user),
):
    task = await db.get(ProjectTask, task_id)
    if not task:
        raise HTTPException(status_code=404, detail="任务不存在")
    for k, v in body.model_dump(exclude_none=True).items():
        setattr(task, k, v)
    await db.flush()
    await _recompute_progress(db, task.project_id)
    await db.commit()
    await db.refresh(task)
    return task


@router.delete("/tasks/{task_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_task(
    task_id: int,
    db: AsyncSession = Depends(get_db),
    _user=Depends(get_current_user),
):
    task = await db.get(ProjectTask, task_id)
    if not task:
        raise HTTPException(status_code=404, detail="任务不存在")
    project_id = task.project_id
    await db.delete(task)
    await db.flush()
    await _recompute_progress(db, project_id)
    await db.commit()


@router.post("/tasks/{task_id}/dispatch-coding", status_code=status.HTTP_201_CREATED)
async def dispatch_task_to_coding(
    task_id: int,
    db: AsyncSession = Depends(get_db),
    _user=Depends(get_current_user),
):
    """一键将项目看板卡片派发给编码 Agent，并自动标记卡片为进行中 / coding_agent 负责。"""
    from app.models.coding_task import CodingTask

    task = await db.get(ProjectTask, task_id)
    if not task:
        raise HTTPException(status_code=404, detail="项目任务不存在")
    proj = await db.get(Project, task.project_id)
    if not proj:
        raise HTTPException(status_code=404, detail="所属项目不存在")

    instruction_parts = [f"项目：{proj.name}", f"看板任务：{task.title}"]
    if task.description.strip():
        instruction_parts.append(f"任务详情：\n{task.description.strip()}")
    if proj.description.strip():
        instruction_parts.append(f"项目背景：{proj.description.strip()}")

    coding_task = CodingTask(
        project_id=proj.id,
        workspace_path=(proj.repo_path or "")[:500],
        title=task.title[:240],
        instruction="\n\n".join(instruction_parts)[:4000],
        status="queued",
        plan_md="",
        proposed_files_json="[]",
        command_log=f"[{datetime.now().strftime('%H:%M:%S')}] 从项目「{proj.name}」看板任务 #{task.id} 一键派发",
    )
    db.add(coding_task)

    task.assignee = "coding_agent"
    if task.status == "backlog":
        task.status = "in_progress"
    await db.flush()
    await _recompute_progress(db, proj.id)
    await db.commit()
    await db.refresh(coding_task)

    return {
        "coding_task_id": coding_task.id,
        "task_id": task.id,
        "project_id": proj.id,
        "workspace_path": coding_task.workspace_path,
        "status": coding_task.status,
        "message": f"已派发到编码 Agent（任务 #{coding_task.id}）",
    }
