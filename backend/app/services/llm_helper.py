"""统一的非流式文本补全助手：优先使用设置页保存的 runtime_config。"""

import logging

import httpx
from openai import AsyncOpenAI

from app.services import runtime_config

logger = logging.getLogger("uvicorn.error")


async def complete_text(system_prompt: str, user_prompt: str, *, temperature: float = 0.4) -> str | None:
    """调用当前已配置的 LLM 返回文本；未配置或调用失败时返回 None（由调用方降级兜底）。"""
    if not runtime_config.chat_configured():
        return None

    cfg = runtime_config.chat()
    try:
        if cfg.protocol == "anthropic":
            base = (cfg.base_url or "https://api.anthropic.com").rstrip("/")
            url = f"{base}/v1/messages" if not base.endswith("/v1") else f"{base}/messages"
            async with httpx.AsyncClient(timeout=90.0) as client:
                resp = await client.post(
                    url,
                    headers={
                        "x-api-key": cfg.api_key,
                        "anthropic-version": "2023-06-01",
                        "content-type": "application/json",
                    },
                    json={
                        "model": cfg.model,
                        "max_tokens": 2400,
                        "temperature": temperature,
                        "system": system_prompt,
                        "messages": [{"role": "user", "content": user_prompt}],
                    },
                )
                resp.raise_for_status()
                data = resp.json()
                parts = [
                    b.get("text", "")
                    for b in data.get("content", [])
                    if isinstance(b, dict) and b.get("type") == "text"
                ]
                return "\n".join(parts).strip() or None

        kwargs: dict = {"api_key": cfg.api_key}
        if cfg.base_url:
            kwargs["base_url"] = cfg.base_url
        client = AsyncOpenAI(**kwargs)
        resp = await client.chat.completions.create(
            model=cfg.model,
            temperature=temperature,
            messages=[
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": user_prompt},
            ],
        )
        if resp.choices and resp.choices[0].message.content:
            return resp.choices[0].message.content.strip()
        return None
    except Exception as e:
        logger.warning("[llm_helper] 调用模型失败，将使用结构化兜底：%s", e)
        return None
