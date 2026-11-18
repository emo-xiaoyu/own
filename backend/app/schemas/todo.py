from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field


class TodoCreate(BaseModel):
    title: str = Field(min_length=1, max_length=300)
    notes: str = ""
    priority: int = Field(default=1, ge=0, le=2)
    due_date: datetime | None = None


class TodoUpdate(BaseModel):
    title: str | None = Field(default=None, min_length=1, max_length=300)
    notes: str | None = None
    priority: int | None = Field(default=None, ge=0, le=2)
    due_date: datetime | None = None
    done: bool | None = None


class TodoOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    title: str
    notes: str
    priority: int
    due_date: datetime | None
    done: bool
    done_at: datetime | None
    created_at: datetime
