"""AI 服务封装：对接任意 OpenAI 兼容接口，提供流式对话。"""

from collections.abc import AsyncIterator

from openai import AsyncOpenAI

from app.core.config import settings


class AIError(Exception):
    """AI 调用异常（未配置 / 网络 / 鉴权等），message 面向用户可读。"""


_client: AsyncOpenAI | None = None


def is_configured() -> bool:
    return bool(settings.openai_api_key)


def get_client() -> AsyncOpenAI:
    global _client
    if not is_configured():
        raise AIError("AI 服务未配置：请在 .env 中设置 OPENAI_API_KEY / OPENAI_BASE_URL 后重启")
    if _client is None:
        kwargs: dict = {"api_key": settings.openai_api_key}
        if settings.openai_base_url:
            kwargs["base_url"] = settings.openai_base_url
        _client = AsyncOpenAI(**kwargs)
    return _client


async def stream_chat(messages: list[dict[str, str]]) -> AsyncIterator[str]:
    """以流式逐段产出模型回复文本。"""
    client = get_client()
    try:
        stream = await client.chat.completions.create(
            model=settings.openai_model,
            messages=messages,
            stream=True,
        )
        async for chunk in stream:
            if chunk.choices and chunk.choices[0].delta.content:
                yield chunk.choices[0].delta.content
    except AIError:
        raise
    except Exception as e:  # 网络、鉴权、模型不存在等统一转成可读信息
        raise AIError(f"调用 AI 服务失败：{e}") from e
