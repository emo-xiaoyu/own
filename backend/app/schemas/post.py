from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field

PostStatus = Literal["draft", "published"]


class PostCreate(BaseModel):
    title: str = Field(min_length=1, max_length=200)
    slug: str = ""
    summary: str = ""
    content_md: str = ""
    tags: list[str] = []
    status: PostStatus = "draft"


class PostUpdate(BaseModel):
    title: str | None = Field(default=None, min_length=1, max_length=200)
    slug: str | None = None
    summary: str | None = None
    content_md: str | None = None
    tags: list[str] | None = None
    status: PostStatus | None = None


class PostOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    title: str
    slug: str
    summary: str
    content_md: str
    tags: list[str]
    status: str
    created_at: datetime
    updated_at: datetime
    published_at: datetime | None
