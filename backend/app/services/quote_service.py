"""每日名言生成：大模型优先，内置语料兜底。

- generate_quote_ai：走运行时 AI 配置（OpenAI 兼容），非流式一次生成；
- FALLBACK_QUOTES：AI 未配置 / 调用失败时的离线语料，按日期确定性轮选；
- compose_quote：统一入口，AI 失败静默回退（名言挂了不该影响首页）。
"""

import logging
from datetime import date

from openai import AsyncOpenAI

from app.services import runtime_config
from app.services.ai_service import AIError

logger = logging.getLogger("uvicorn.error")

MAX_PER_DAY = 5
_MAX_CONTENT_LEN = 80
_TIMEOUT_SECONDS = 25.0

# 内置正能量语料（AI 不可用时的兜底，按日期轮选保证每天不一样）
FALLBACK_QUOTES: list[tuple[str, str]] = [
    ("种一棵树最好的时间是十年前，其次是现在。", "非洲谚语"),
    ("凡心所向，素履以往；生如逆旅，一苇以航。", "七堇年"),
    ("我们必须相信，我们的天赋是用来做某种事情的。", "居里夫人"),
    ("夜暗方显万颗星，灯明始见一缕尘。", "《月亮与六便士》"),
    ("生活不是等待风暴过去，而是学会在雨中起舞。", "薇薇安·格林"),
    ("但行好事，莫问前程。", "《增广贤文》"),
    ("万物皆有裂痕，那是光照进来的地方。", "莱昂纳德·科恩"),
    ("你要悄悄拔尖，然后惊艳所有人。", "网络流行语"),
    ("日日行，不怕千万里；常常做，不怕千万事。", "《格言联璧》"),
    ("世界以痛吻我，要我报之以歌。", "泰戈尔"),
    ("没有一个冬天不可逾越，没有一个春天不会来临。", "《南方周末》"),
    ("怕什么真理无穷，进一寸有一寸的欢喜。", "胡适"),
    ("黑夜给了我黑色的眼睛，我却用它寻找光明。", "顾城"),
    ("所谓无底深渊，下去，也是前程万里。", "木心"),
    ("星星发亮是为了让每一个人有一天都能找到属于自己的星星。", "《小王子》"),
    ("心中有丘壑，眉目作山河。", "李爱玲"),
]

_SYSTEM_PROMPT = (
    "你是「暖房」花园网站的每日名言生成器。生成一条正能量的名言，要求：\n"
    "1. 中文，20 字以内，给人温暖、鼓励或力量；\n"
    "2. 优先选用中外名人的真实名言或经典书籍句子，也可以自己创作一句清新的话；\n"
    "3. 附上出处（作者名或《书名》），自创的写「暖房园丁」；\n"
    "4. 严禁与“已有名言”列表里的任何一条重复或高度相似；\n"
    "5. 只输出一行，格式：名言内容｜出处\n"
)


async def generate_quote_ai(existing: list[str]) -> tuple[str, str]:
    """调用大模型生成一条名言；未配置或失败时抛 AIError。"""
    cfg = runtime_config.chat()
    if not (cfg.api_key and cfg.model):
        raise AIError("AI 服务未配置")
    kwargs: dict = {"api_key": cfg.api_key, "timeout": _TIMEOUT_SECONDS}
    if cfg.base_url:
        kwargs["base_url"] = cfg.base_url
    client = AsyncOpenAI(**kwargs)
    return await _ask_ai(client, cfg.model, existing)


async def _ask_ai(client: AsyncOpenAI, model: str, existing: list[str]) -> tuple[str, str]:
    listing = "\n".join(f"- {c}" for c in existing) or "（暂无）"
    try:
        resp = await client.chat.completions.create(
            model=model,
            messages=[
                {"role": "system", "content": _SYSTEM_PROMPT},
                {"role": "user", "content": f"已有名言：\n{listing}"},
            ],
            max_tokens=120,
            temperature=0.9,
        )
    except Exception as e:  # 网络、鉴权、超时等
        raise AIError(f"生成失败：{e}") from e
    raw = (resp.choices[0].message.content or "").strip() if resp.choices else ""
    content, source = _parse(raw)
    if not content:
        raise AIError("模型返回为空")
    return content, source


def _parse(raw: str) -> tuple[str, str]:
    """容错解析「内容｜出处」：兼容全角/半角竖线、破折号、多余引号与换行。"""
    line = raw.splitlines()[0].strip() if raw.strip() else ""
    for sep in ("｜", "|", "——", "—", "--"):
        if sep in line:
            head, _, tail = line.partition(sep)
            return _clean(head), _clean(tail)[:60]
    return _clean(line), ""


def _clean(text: str) -> str:
    return text.strip().strip("“”\"'「」《》").strip()[:_MAX_CONTENT_LEN]


def pick_fallback(day: date, existing: list[str]) -> tuple[str, str]:
    """按日期确定性选一条内置语料，尽量避开今日已出现过的内容。"""
    used = set(existing)
    base = day.toordinal() % len(FALLBACK_QUOTES)
    for offset in range(len(FALLBACK_QUOTES)):
        content, source = FALLBACK_QUOTES[(base + offset) % len(FALLBACK_QUOTES)]
        if content not in used:
            return content, source
    return FALLBACK_QUOTES[base]  # 全撞了（几乎不可能）就复用基位


async def compose_quote(day: date, existing: list[str]) -> tuple[str, str, bool]:
    """统一入口：AI 优先，失败回退内置语料。返回 (内容, 出处, 是否来自AI)。"""
    try:
        content, source = await generate_quote_ai(existing)
        return content, source, True
    except AIError as e:
        logger.warning("[quote] AI 生成失败，用内置语料兜底：%s", e)
        content, source = pick_fallback(day, existing)
        return content, source, False
