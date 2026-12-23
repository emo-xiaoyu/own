import json
import re
from datetime import datetime

import httpx
from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, Field
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.deps import get_current_user, get_db
from app.models.learning import LearningItem
from app.services.llm_helper import complete_text

router = APIRouter(prefix="/learning", tags=["learning"])


class Flashcard(BaseModel):
    q: str
    a: str
    mastered: bool = False
    interval_days: int = 0
    next_review_at: str = ""
    reviews: int = 0


class ReviewCardIn(BaseModel):
    card_index: int = Field(ge=0)
    rating: str = Field(pattern="^(again|good|easy)$")


class LearningAnalyzeIn(BaseModel):
    topic_or_url: str = Field(min_length=1, max_length=1000)
    source_type: str = "topic"  # topic | url | article | video


class LearningUpdate(BaseModel):
    title: str | None = None
    status: str | None = None
    mastery: int | None = Field(default=None, ge=0, le=100)
    summary_md: str | None = None
    flashcards: list[Flashcard] | None = None
    tags: list[str] | None = None


class LearningOut(BaseModel):
    id: int
    title: str
    source_url: str
    source_type: str
    status: str
    mastery: int
    summary_md: str
    flashcards: list[Flashcard]
    tags: list[str]
    created_at: datetime
    updated_at: datetime


def _to_out(row: LearningItem) -> LearningOut:
    try:
        cards = [Flashcard(**c) for c in json.loads(row.flashcards_json or "[]")]
    except Exception:
        cards = []
    try:
        tags = json.loads(row.tags_json or "[]")
    except Exception:
        tags = []
    return LearningOut(
        id=row.id,
        title=row.title,
        source_url=row.source_url,
        source_type=row.source_type,
        status=row.status,
        mastery=row.mastery,
        summary_md=row.summary_md,
        flashcards=cards,
        tags=tags,
        created_at=row.created_at,
        updated_at=row.updated_at,
    )


async def _fetch_url_text(url: str) -> tuple[str, str]:
    """轻量抓取网页标题和正文文本，供 AI 拆解学习。"""
    try:
        async with httpx.AsyncClient(timeout=15.0, follow_redirects=True) as client:
            resp = await client.get(
                url,
                headers={"User-Agent": "Mozilla/5.0 (compatible; KoraLearningBot/1.0)"},
            )
            resp.raise_for_status()
            html = resp.text
        title_m = re.search(r"<title[^>]*>(.*?)</title>", html, re.I | re.S)
        title = re.sub(r"\s+", " ", title_m.group(1)).strip() if title_m else url
        cleaned = re.sub(r"<(script|style|noscript)[^>]*>.*?</\1>", " ", html, flags=re.I | re.S)
        cleaned = re.sub(r"<[^>]+>", " ", cleaned)
        cleaned = re.sub(r"\s+", " ", cleaned).strip()
        return title[:200], cleaned[:5000]
    except Exception:
        return url[:200], ""


def _parse_json_block(text: str) -> dict | None:
    if not text:
        return None
    m = re.search(r"```(?:json)?\s*(\{.*?\})\s*```", text, re.S)
    candidate = m.group(1) if m else text
    start = candidate.find("{")
    end = candidate.rfind("}")
    if start == -1 or end == -1 or end <= start:
        return None
    try:
        return json.loads(candidate[start : end + 1])
    except json.JSONDecodeError:
        return None


@router.get("", response_model=list[LearningOut])
async def list_learning(
    db: AsyncSession = Depends(get_db),
    _user=Depends(get_current_user),
):
    rows = (await db.scalars(select(LearningItem).order_by(LearningItem.updated_at.desc()))).all()
    return [_to_out(r) for r in rows]


@router.post("/analyze", response_model=LearningOut, status_code=status.HTTP_201_CREATED)
async def analyze_learning(
    body: LearningAnalyzeIn,
    db: AsyncSession = Depends(get_db),
    _user=Depends(get_current_user),
):
    raw = body.topic_or_url.strip()
    is_url = raw.startswith("http://") or raw.startswith("https://")
    source_url = raw if is_url else ""
    source_type = "url" if is_url else body.source_type

    page_title, page_text = (await _fetch_url_text(raw)) if is_url else (raw[:200], "")

    prompt = (
        f"学习输入：{raw}\n"
        + (f"网页标题：{page_title}\n网页正文节选：\n{page_text}\n" if page_text else "")
        + "\n请严格返回一个 JSON 对象（不要多余解释），字段如下：\n"
        + '{\n'
        + '  "title": "精炼的学习主题标题",\n'
        + '  "tags": ["标签1", "标签2", "标签3"],\n'
        + '  "summary_md": "结构化 Markdown 学习指南（包含：核心概念、学习路线 3-5 步、实战练习建议）",\n'
        + '  "flashcards": [\n'
        + '    {"q": "核心概念自测问题1", "a": "清晰简洁的答案1"},\n'
        + '    {"q": "核心概念自测问题2", "a": "清晰简洁的答案2"},\n'
        + '    {"q": "核心概念自测问题3", "a": "清晰简洁的答案3"},\n'
        + '    {"q": "核心概念自测问题4", "a": "清晰简洁的答案4"}\n'
        + "  ]\n"
        + "}"
    )

    ai_raw = await complete_text(
        system_prompt="你是 Kora 学习空间的导师，擅长把复杂概念或文章拆解为清晰的学习路线与记忆闪卡。务必输出合法 JSON。",
        user_prompt=prompt,
        temperature=0.35,
    )
    parsed = _parse_json_block(ai_raw or "")

    if parsed:
        title = str(parsed.get("title") or page_title)[:240]
        summary_md = str(parsed.get("summary_md") or "")
        tags = [str(t) for t in (parsed.get("tags") or [])][:6]
        raw_cards = parsed.get("flashcards") or []
        cards = [
            {"q": str(c.get("q", "")).strip(), "a": str(c.get("a", "")).strip(), "mastered": False}
            for c in raw_cards
            if isinstance(c, dict) and c.get("q") and c.get("a")
        ]
    else:
        title = page_title[:240]
        tags = ["待学习", "URL" if is_url else "新主题"]
        summary_md = "\n".join(
            [
                f"# {title}",
                "",
                "> 提示：在「系统与 Bot」配置 AI 模型后，Kora 会自动为你生成深度教程与专属测验闪卡。",
                "",
                "## 学习路线框架",
                "1. **建立全局认知**：明确核心问题、适用场景与关键术语。",
                "2. **最小可行实践**：动手跑通一个最小 Demo 或复现核心案例。",
                "3. **费曼输出复盘**：用自己的话写一篇笔记并完成右侧自测闪卡。",
                *(["", "## 抓取的网页摘要", page_text[:600] + "…"] if page_text else []),
            ]
        )
        cards = [
            {"q": f"「{title}」最核心解决的是什么问题？", "a": "用一句话说明它要解决的痛点与核心价值。", "mastered": False},
            {"q": f"「{title}」有哪些关键组成部分或核心概念？", "a": "列出 3 个最重要的核心概念及其关系。", "mastered": False},
            {"q": f"如何在实际项目中落地应用「{title}」？", "a": "设计一个 30 分钟内可跑通的最小实践。", "mastered": False},
        ]

    item = LearningItem(
        title=title,
        source_url=source_url,
        source_type=source_type,
        status="learning",
        mastery=0,
        summary_md=summary_md,
        flashcards_json=json.dumps(cards, ensure_ascii=False),
        tags_json=json.dumps(tags, ensure_ascii=False),
    )
    db.add(item)
    await db.commit()
    await db.refresh(item)
    return _to_out(item)


@router.patch("/{item_id}", response_model=LearningOut)
async def update_learning(
    item_id: int,
    body: LearningUpdate,
    db: AsyncSession = Depends(get_db),
    _user=Depends(get_current_user),
):
    item = await db.get(LearningItem, item_id)
    if not item:
        raise HTTPException(status_code=404, detail="学习条目不存在")

    if body.title is not None:
        item.title = body.title
    if body.status is not None:
        item.status = body.status
    if body.summary_md is not None:
        item.summary_md = body.summary_md
    if body.tags is not None:
        item.tags_json = json.dumps(body.tags, ensure_ascii=False)
    if body.flashcards is not None:
        cards_data = [c.model_dump() for c in body.flashcards]
        item.flashcards_json = json.dumps(cards_data, ensure_ascii=False)
        if cards_data:
            mastered_cnt = sum(1 for c in cards_data if c.get("mastered"))
            item.mastery = round((mastered_cnt / len(cards_data)) * 100)
            if item.mastery == 100:
                item.status = "mastered"
            elif item.mastery > 0 and item.status == "queued":
                item.status = "learning"
    elif body.mastery is not None:
        item.mastery = body.mastery

    await db.commit()
    await db.refresh(item)
    return _to_out(item)


@router.delete("/{item_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_learning(
    item_id: int,
    db: AsyncSession = Depends(get_db),
    _user=Depends(get_current_user),
):
    item = await db.get(LearningItem, item_id)
    if not item:
        raise HTTPException(status_code=404, detail="学习条目不存在")
    await db.delete(item)
    await db.commit()


@router.post("/{item_id}/review-card", response_model=LearningOut)
async def review_flashcard(
    item_id: int,
    body: ReviewCardIn,
    db: AsyncSession = Depends(get_db),
    _user=Depends(get_current_user),
):
    """间隔重复复习评分：again 重置 / good 进阶(1→3→7→14→30天) / easy 快速进阶(3→7→14→30→60天)。"""
    from datetime import timedelta, timezone

    item = await db.get(LearningItem, item_id)
    if not item:
        raise HTTPException(status_code=404, detail="学习条目不存在")

    try:
        cards = json.loads(item.flashcards_json or "[]")
    except Exception:
        cards = []
    if body.card_index >= len(cards):
        raise HTTPException(status_code=400, detail="闪卡索引超出范围")

    card = dict(cards[body.card_index])
    prev_interval = int(card.get("interval_days") or 0)
    reviews = int(card.get("reviews") or 0) + 1

    good_steps = [1, 3, 7, 14, 30]
    easy_steps = [3, 7, 14, 30, 60]

    if body.rating == "again":
        next_interval = 0
        card["mastered"] = False
    elif body.rating == "good":
        next_interval = next((s for s in good_steps if s > prev_interval), 30)
        card["mastered"] = True
    else:  # easy
        next_interval = next((s for s in easy_steps if s > prev_interval), 60)
        card["mastered"] = True

    now = datetime.now(timezone.utc)
    card["interval_days"] = next_interval
    card["reviews"] = reviews
    card["next_review_at"] = (now + timedelta(days=next_interval)).strftime("%Y-%m-%d")
    cards[body.card_index] = card

    item.flashcards_json = json.dumps(cards, ensure_ascii=False)
    mastered_cnt = sum(1 for c in cards if isinstance(c, dict) and c.get("mastered"))
    item.mastery = round((mastered_cnt / len(cards)) * 100) if cards else 0
    if item.mastery == 100:
        item.status = "mastered"
    elif item.mastery > 0:
        item.status = "learning"
    else:
        item.status = "learning"

    await db.commit()
    await db.refresh(item)
    return _to_out(item)


@router.post("/{item_id}/to-note")
async def convert_learning_to_note(
    item_id: int,
    db: AsyncSession = Depends(get_db),
    _user=Depends(get_current_user),
):
    """将学习指南与自测闪卡一键沉淀为个人知识库笔记并同步 RAG 向量索引。"""
    import logging
    from app.models.note import Note
    from app.services import knowledge_service

    item = await db.get(LearningItem, item_id)
    if not item:
        raise HTTPException(status_code=404, detail="学习条目不存在")

    out = _to_out(item)
    sections = []
    if out.source_url:
        sections.append(f"> 原文参考：{out.source_url}\n")
    if out.summary_md.strip():
        sections.append(out.summary_md.strip())
    if out.flashcards:
        sections.append("\n---\n\n## 自测闪卡整理\n")
        for idx, card in enumerate(out.flashcards, 1):
            sections.append(f"### Q{idx}. {card.q}\n\n{card.a}\n")

    note_tags = list(dict.fromkeys(["学习沉淀", *out.tags]))[:6]
    note = Note(
        title=f"学习沉淀：{out.title}"[:200],
        content_md="\n\n".join(sections),
        tags=note_tags,
        is_public=False,
    )
    db.add(note)
    await db.commit()
    await db.refresh(note)

    try:
        await knowledge_service.index_note_safe(note)
    except Exception as e:  # noqa: BLE001
        logging.getLogger("uvicorn.error").warning("[learning] 沉淀笔记 RAG 索引失败：%s", e)

    return {
        "note_id": note.id,
        "title": note.title,
        "message": f"已沉淀为笔记《{note.title}》（#{note.id}）并同步知识库索引",
    }
