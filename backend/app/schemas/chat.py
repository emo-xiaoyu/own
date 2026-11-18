from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field


class ChatSessionCreate(BaseModel):
    title: str | None = Field(default=None, max_length=200)


class ChatSessionOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    title: str
    created_at: datetime
    updated_at: datetime


class ChatMessageOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    role: str
    content: str
    created_at: datetime


class ChatCompleteIn(BaseModel):
    content: str = Field(min_length=1)


class AIStatusOut(BaseModel):
    configured: bool
    model: str
    base_url: str
    embedding_configured: bool = False
    embedding_model: str = ""


class AIConfigIn(BaseModel):
    """设置页保存的 AI 配置。api_key 留空 = 保持已保存的 key 不变。"""

    protocol: str = Field(default="openai", pattern="^(openai|openai_responses|anthropic)$")
    base_url: str = Field(default="", max_length=500)
    api_key: str = Field(default="", max_length=500)
    model: str = Field(default="", max_length=100)
    embedding_base_url: str = Field(default="", max_length=500)
    embedding_api_key: str = Field(default="", max_length=500)
    embedding_model: str = Field(default="", max_length=100)


class AIConfigOut(BaseModel):
    chat_configured: bool
    protocol: str
    base_url: str
    model: str
    api_key_set: bool
    api_key_masked: str
    embedding_configured: bool
    embedding_base_url: str
    embedding_model: str
    embedding_api_key_set: bool
    embedding_api_key_masked: str


class AITestOut(BaseModel):
    ok: bool
    reply: str = ""
    error: str = ""
