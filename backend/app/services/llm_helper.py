"""统一的非流式文本补全助手：完整支持 OpenAI Chat Completions / OpenAI Responses / Anthropic Messages。"""

import logging

from langchain_anthropic import ChatAnthropic
from langchain_core.messages import HumanMessage, SystemMessage
from langchain_openai import ChatOpenAI

from app.services import runtime_config

logger = logging.getLogger("uvicorn.error")


def build_chat_model(
    protocol: str,
    base_url: str,
    api_key: str,
    model: str,
    *,
    temperature: float = 0.3,
    streaming: bool = False,
):
    """按协议构建 LangChain 模型（支持 openai / openai_responses / anthropic）。"""
    if protocol == "anthropic":
        return ChatAnthropic(
            model=model,
            api_key=api_key,
            base_url=base_url or None,
            temperature=temperature,
            streaming=streaming,
        )
    return ChatOpenAI(
        model=model,
        api_key=api_key,
        base_url=base_url or None,
        temperature=temperature,
        streaming=streaming,
        use_responses_api=(protocol == "openai_responses"),
    )


def _extract_text(content) -> str:
    if isinstance(content, str):
        return content.strip()
    if isinstance(content, list):
        parts = []
        for item in content:
            if isinstance(item, str):
                parts.append(item)
            elif isinstance(item, dict) and item.get("type") in ("text", "output_text"):
                parts.append(str(item.get("text") or ""))
        return "\n".join(p for p in parts if p).strip()
    return str(content or "").strip()


async def complete_text(system_prompt: str, user_prompt: str, *, temperature: float = 0.4) -> str | None:
    """调用当前已配置的 LLM 返回文本；未配置或调用失败时返回 None（由调用方降级兜底）。"""
    if not runtime_config.chat_configured():
        return None

    cfg = runtime_config.chat()
    try:
        llm = build_chat_model(
            cfg.protocol,
            cfg.base_url,
            cfg.api_key,
            cfg.model,
            temperature=temperature,
            streaming=False,
        )
        resp = await llm.ainvoke(
            [SystemMessage(content=system_prompt), HumanMessage(content=user_prompt)]
        )
        text = _extract_text(resp.content)
        return text or None
    except Exception as e:
        logger.warning("[llm_helper] 调用模型失败（protocol=%s），将使用结构化兜底：%s", cfg.protocol, e)
        return None
