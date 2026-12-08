from datetime import datetime

from sqlalchemy import DateTime, ForeignKey, String, Text, func
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base


class CodingTask(Base):
    __tablename__ = "coding_tasks"

    id: Mapped[int] = mapped_column(primary_key=True)
    project_id: Mapped[int | None] = mapped_column(
        ForeignKey("projects.id", ondelete="SET NULL"), nullable=True, index=True
    )
    workspace_path: Mapped[str] = mapped_column(String(500), default="")
    title: Mapped[str] = mapped_column(String(240))
    instruction: Mapped[str] = mapped_column(Text, default="")
    status: Mapped[str] = mapped_column(String(30), default="queued")  # queued | running | done | failed
    plan_md: Mapped[str] = mapped_column(Text, default="")
    proposed_files_json: Mapped[str] = mapped_column(Text, default="[]")  # [{path, content, summary}]
    command_log: Mapped[str] = mapped_column(Text, default="")
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now()
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now()
    )
