from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field


class NoteCreate(BaseModel):
    title: str = Field(default="无标题", max_length=200)
    content_md: str = ""
    tags: list[str] = []
    pinned: bool = False
    is_public: bool = False


class NoteUpdate(BaseModel):
    title: str | None = Field(default=None, max_length=200)
    content_md: str | None = None
    tags: list[str] | None = None
    pinned: bool | None = None
    is_public: bool | None = None


class NoteOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    title: str
    content_md: str
    tags: list[str]
    pinned: bool
    is_public: bool
    created_at: datetime
    updated_at: datetime
