"""AI 智能体服务：deepagents 封装，带通用工具箱，流式输出。

deepagents 跑在 LangGraph 上（图节点 model/tools，见 create_deep_agent），
这里把它的流事件映射为聊天 SSE 的载荷：{delta} 文本增量、{tool} 工具起止。

工具箱：
  - search_knowledge  检索个人知识库（RAG）
  - web_search        联网搜索（智谱搜索，复用聊天密钥）
  - fetch_url         抓取网页正文（含内网防护）
  - get_current_time  当前北京时间
  - create_todo       创建待办
  - create_note       保存笔记（自动同步知识库索引）
"""

import asyncio
import html as html_lib
import ipaddress
import logging
import re
import socket
from collections.abc import AsyncIterator
from datetime import datetime, timedelta, timezone

import httpx
from deepagents import create_deep_agent
from langchain_anthropic import ChatAnthropic
from langchain_core.messages import (
    AIMessage,
    AIMessageChunk,
    HumanMessage,
    SystemMessage,
    ToolMessage,
)
from langchain_core.tools import tool
from langchain_openai import ChatOpenAI
from sqlalchemy import select

from app.core.config import settings
from app.db.session import SessionLocal
from app.models.chat import ChatMessage, ChatSession
from app.models.memory import AgentMemory
from app.models.note import Note
from app.models.todo import Todo
from app.services import knowledge_service, runtime_config
from app.services.ai_service import AIError
from app.services.workbench_tools import WORKBENCH_TOOLS

logger = logging.getLogger("uvicorn.error")

SYSTEM_PROMPT = (
    "你是个人智能工作台「Kora OS」里的全站 AI 中枢助手。回答保持简洁、准确、务实，默认使用中文。\n"
    "你可以直接读取并操作用户的整个工作台，可用工具与使用原则：\n"
    "- get_workbench_overview：用户问「今天有什么安排 / 总结工作台现状 / 帮我规划」时先调一次拿全盘快照。\n"
    "- list_todos / create_todo / complete_todo：查询、新建或完成待办事项；操作后明确告知待办编号与内容。\n"
    "- search_knowledge / list_notes / create_note：语义问答查个人知识库用 search_knowledge 并注明出处；"
    "按最近列表、关键词或标签找笔记用 list_notes；用户要记录内容时用 create_note。\n"
    "- list_projects / create_project_task / update_project_task_status：查看项目看板进度与任务，新建任务或推进任务状态。\n"
    "- list_learning_items / create_learning_item：查看学习空间进度与待复习闪卡，或把新主题/链接加入学习空间并生成闪卡。\n"
    "- list_digests：查看近期每日/每周复盘摘要。\n"
    "- list_coding_tasks / create_coding_task：查看云端编程 Agent 任务，或把开发需求派发到编程任务队列。\n"
    "- web_search / fetch_url：知识库之外的时事、文档、网上资料先搜索或抓取网页再答，注明来源。\n"
    "- get_current_time：涉及今天日期、星期、倒计时的问题先查时间。\n"
    "- remember / recall_memories：长期记忆。用户说「记住…」必须调 remember；"
    "对话中出现稳定的用户偏好、事实、计划时也主动记；不确定是否记得时先 recall 再答。\n"
    "对话开头可能附带「长期记忆」与「本会话摘要」两段背景信息，请把它们当作已知前提。\n"
    "闲聊和简单常识直接回答，不要滥用工具；涉及写操作（创建/修改状态/派发任务）时清晰回报结果。"
)


@tool
async def search_knowledge(query: str) -> str:
    """检索用户的个人知识库（笔记与已发布文章），返回最相关的原文片段。"""
    return await knowledge_service.search(query)


# ---------- 联网搜索（多服务商：百度千帆 AI 搜索 / 智谱搜索） ----------

SEARCH_ENGINE = "search_std"  # 智谱搜索档位；付费账号可改 search_pro


def _search_provider_chain() -> list[str]:
    """按配置返回尝试顺序（AGENT_WEB_SEARCH_PROVIDERS，逗号分隔，去重）。"""
    if not settings.agent_web_search_enabled:
        return []
    raw = settings.agent_web_search_providers or "zhipu"
    seen: set[str] = set()
    chain: list[str] = []
    for p in raw.split(","):
        p = p.strip().lower()
        if p and p not in seen:
            seen.add(p)
            chain.append(p)
    return chain


def _format_refs(refs: list[dict], count: int) -> str:
    """把 baidu(references) / zhipu(search_result) 两种结果统一成编号清单。"""
    lines = []
    for i, r in enumerate(refs[:count], 1):
        title = str(r.get("title") or "").strip()
        link = str(r.get("url") or r.get("link") or "").strip()
        content = str(r.get("content") or "").strip()
        if len(content) > 320:
            content = content[:320] + "…"
        date = str(r.get("date") or "").strip()
        head = f"{i}. {title}（{date}）" if date else f"{i}. {title}"
        lines.append(f"{head}\n   {link}\n   {content}" if content else f"{head}\n   {link}")
    return "\n".join(lines)


def _zhipu_search_endpoint() -> tuple[str, str] | None:
    """聊天服务是智谱时，复用其 api_key 调搜索接口。

    聊天 base_url 可能是 OpenAI 兼容口（…/api/v1），而搜索接口固定在
    …/api/paas/v4/web_search，所以只取 host 重新拼路径。
    """
    cfg = runtime_config.chat()
    base = (cfg.base_url or "").rstrip("/")
    if not base or not cfg.api_key or "bigmodel.cn" not in base:
        return None
    m = re.match(r"(https?://[^/]+)", base)
    host = m.group(1) if m else "https://open.bigmodel.cn"
    return f"{host}/api/paas/v4/web_search", cfg.api_key


async def _baidu_search(query: str, count: int) -> str:
    """百度千帆 AI 搜索（qianfan.baidubce.com/v2/ai_search/web_search）。"""
    async with httpx.AsyncClient(timeout=20) as client:
        resp = await client.post(
            settings.agent_web_search_baidu_url,
            headers={"Authorization": f"Bearer {settings.agent_web_search_baidu_api_key}"},
            json={
                "messages": [{"role": "user", "content": f"搜索：{query}"}],
                "search_source": "baidu_search_v2",
            },
        )
        resp.raise_for_status()
        data = resp.json()
    refs = data.get("references") or []
    if not refs:
        return ""
    return _format_refs(refs, count)


async def _zhipu_search(query: str, count: int, endpoint: tuple[str, str]) -> str:
    """智谱搜索（复用聊天密钥）。"""
    url, key = endpoint
    async with httpx.AsyncClient(timeout=20) as client:
        resp = await client.post(
            url,
            headers={"Authorization": f"Bearer {key}"},
            json={
                "search_engine": SEARCH_ENGINE,
                "search_query": query,
                "count": count,
            },
        )
        resp.raise_for_status()
        data = resp.json()
    refs = data.get("search_result") or []
    if not refs:
        return ""
    return _format_refs(refs, count)


@tool
async def web_search(query: str, count: int = 5) -> str:
    """联网搜索最新信息，返回若干条结果的标题、链接和摘要。适用于时事、新技术、网上资料等知识库之外的问题。"""
    chain = _search_provider_chain()
    if not chain:
        return "联网搜索已在配置中关闭（AGENT_WEB_SEARCH_ENABLED=false）。"
    count = max(1, min(int(count), 10))
    problems = []
    for provider in chain:
        try:
            if provider == "baidu":
                if not settings.agent_web_search_baidu_api_key:
                    problems.append("baidu：未配置 AGENT_WEB_SEARCH_BAIDU_API_KEY")
                    continue
                result = await _baidu_search(query, count)
            elif provider == "zhipu":
                endpoint = _zhipu_search_endpoint()
                if endpoint is None:
                    problems.append("zhipu：聊天服务不是智谱，无法复用密钥")
                    continue
                result = await _zhipu_search(query, count, endpoint)
            else:
                problems.append(f"{provider}：未知服务商（支持 baidu / zhipu）")
                continue
            if result:
                return result
            problems.append(f"{provider}：没有返回结果")
        except Exception as e:  # noqa: BLE001 - 错误汇总后交给模型转述
            problems.append(f"{provider}：{e}")
    return "联网搜索失败：" + "；".join(problems)


# ---------- 网页阅读 ----------


def _host_is_public(host: str) -> bool:
    """SSRF 防护：解析出的所有 IP 都必须是公网地址。"""
    try:
        infos = socket.getaddrinfo(host, None)
    except socket.gaierror:
        return False
    for info in infos:
        try:
            ip = ipaddress.ip_address(info[4][0])
        except ValueError:
            continue
        if ip.is_private or ip.is_loopback or ip.is_link_local or ip.is_reserved:
            return False
    return True


def _html_to_text(raw: str) -> str:
    raw = re.sub(r"(?is)<(script|style|noscript|svg)[^>]*>.*?</\1>", " ", raw)
    title = ""
    if m := re.search(r"(?is)<title[^>]*>(.*?)</title>", raw):
        title = html_lib.unescape(m.group(1)).strip()
    text = html_lib.unescape(re.sub(r"(?is)<[^>]+>", " ", raw))
    text = re.sub(r"\s+", " ", text).strip()
    return (f"标题：{title}\n" if title else "") + text


@tool
async def fetch_url(url: str, max_chars: int = 4000) -> str:
    """抓取网页或接口并提取正文文本。用于深入阅读搜索结果，或读取用户提供的链接。"""
    if not re.match(r"^https?://", url or ""):
        return "仅支持 http/https 链接。"
    host = re.sub(r"^https?://", "", url).split("/", 1)[0].split(":")[0]
    if not await asyncio.to_thread(_host_is_public, host):
        return "拒绝访问：目标是内网或本机地址。"
    try:
        async with httpx.AsyncClient(
            timeout=25,
            follow_redirects=True,
            headers={"User-Agent": "Mozilla/5.0 (workbench-greenhouse-gardener)"},
        ) as client:
            resp = await client.get(url)
            resp.raise_for_status()
    except Exception as e:  # noqa: BLE001
        return f"抓取失败：{e}"
    body = resp.text
    ctype = resp.headers.get("content-type", "")
    text = _html_to_text(body) if "html" in ctype or body.lstrip()[:1] == "<" else body
    limit = max(500, min(int(max_chars), 12000))
    if len(text) > limit:
        text = text[:limit] + f"…（已截断，全文约 {len(text)} 字）"
    return text or "（页面没有可提取的文本）"


# ---------- 时间 ----------


@tool
def get_current_time() -> str:
    """获取当前日期和时间（北京时间）。涉及今天、星期、日期计算的问题先调用它。"""
    now = datetime.now(timezone(timedelta(hours=8)))
    weekdays = "一二三四五六日"
    return (
        now.strftime("%Y-%m-%d %H:%M:%S")
        + f" 星期{weekdays[now.weekday()]}"
        + "（北京时间）"
    )


# ---------- 写入工作台 ----------


@tool
async def create_todo(title: str, notes: str = "", priority: int = 1, due_date: str = "") -> str:
    """创建一条待办。priority：0 低 / 1 中 / 2 高；due_date 为 'YYYY-MM-DD' 或 'YYYY-MM-DD HH:MM'，可留空。"""
    prio = max(0, min(int(priority), 2))
    due = None
    if due_date and due_date.strip():
        for fmt in ("%Y-%m-%d %H:%M", "%Y-%m-%d"):
            try:
                due = datetime.strptime(due_date.strip(), fmt)
                break
            except ValueError:
                continue
        if due is None:
            return f"日期格式无法识别：{due_date}（应为 YYYY-MM-DD 或 YYYY-MM-DD HH:MM），待办未创建。"
    async with SessionLocal() as db:
        todo = Todo(
            title=title.strip()[:300],
            notes=notes or "",
            priority=prio,
            due_date=due,
            done=False,
        )
        db.add(todo)
        await db.commit()
    label = ("低", "中", "高")[prio]
    due_text = f"，截止 {due_date.strip()}" if due else ""
    return f"已创建待办 #{todo.id}「{todo.title}」（优先级：{label}{due_text}）"


@tool
async def create_note(title: str, content_md: str, tags: str = "", is_public: bool = False) -> str:
    """把内容保存为一条新笔记（默认私有）。tags 用英文逗号分隔；用户说「记一下 / 存成笔记」时使用。"""
    tag_list = [t.strip() for t in tags.split(",") if t.strip()] if tags else []
    async with SessionLocal() as db:
        note = Note(
            title=title.strip()[:200] or "无标题",
            content_md=content_md or "",
            tags=tag_list,
            is_public=bool(is_public),
        )
        db.add(note)
        await db.commit()
        await db.refresh(note)
        try:
            await knowledge_service.index_note_safe(note)
        except Exception as e:  # noqa: BLE001
            logger.warning("[agent] 新笔记的知识库索引失败（可稍后手动重建）：%s", e)
    scope = "公开" if note.is_public else "私有"
    return f"已保存{scope}笔记《{note.title}》（#{note.id}），并已尝试同步知识库索引。"


# ---------- 长期记忆 ----------


@tool
async def remember(content: str, kind: str = "fact") -> str:
    """把重要信息存入长期记忆，跨会话保留。用户说「记住…」时必须调用；
    对话中出现稳定的用户偏好、事实、计划时也应主动调用。
    kind：fact 事实 / preference 偏好 / plan 计划。"""
    kind = kind if kind in ("fact", "preference", "plan") else "fact"
    text = content.strip()[:500]
    if not text:
        return "内容为空，未记住。"
    async with SessionLocal() as db:
        row = AgentMemory(content=text, kind=kind, source="agent")
        db.add(row)
        await db.commit()
    return f"已记住（#{row.id}，{kind}）：{text[:80]}"


@tool
async def recall_memories(query: str = "") -> str:
    """回忆长期记忆。不传 query 返回最近记忆；传关键词则筛选包含该词的记忆。"""
    async with SessionLocal() as db:
        rows = (
            await db.scalars(select(AgentMemory).order_by(AgentMemory.id.desc()).limit(50))
        ).all()
    if query.strip():
        q = query.strip()
        rows = [r for r in rows if q in r.content]
    if not rows:
        return "（长期记忆为空，或没有包含该关键词的记忆）"
    return "\n".join(f"- [{r.kind}] {r.content}" for r in reversed(rows[-30:]))


# ---------- 上下文管理 ----------

# 历史消息字符预算（中文约等于 token 量级，glm 长上下文下这个预算兼顾效果与成本）
HISTORY_CHAR_BUDGET = 14000
# 滑出窗口且未被摘要的新消息达到该数量，才值得花一次摘要调用
SUMMARY_MIN_NEW = 6


def pick_tail_by_budget(
    msgs: list, budget: int = HISTORY_CHAR_BUDGET, keep_min: int = 4, hard_cap: int = 60
) -> list:
    """从最新往回挑历史消息，总字符数不超过 budget；
    无论如何保留最近 keep_min 条；单次最多 hard_cap 条。保持原顺序。"""

    def _content(m) -> str:
        return (m.get("content") if isinstance(m, dict) else m.content) or ""

    tail: list = []
    total = 0
    for m in list(reversed(msgs[-hard_cap:])):
        cost = len(_content(m)) + 8
        if tail and total + cost > budget and len(tail) >= keep_min:
            break
        tail.append(m)
        total += cost
    tail.reverse()
    return tail


async def summarize_messages(prev_summary: str, msgs: list) -> str | None:
    """把一批旧消息（含此前摘要）融合成 ≤300 字的滚动摘要，失败返回 None。"""
    lines = []
    for m in msgs:
        role = "用户" if m["role"] == "user" else "助手"
        c = (m["content"] or "").strip()
        if len(c) > 400:
            c = c[:400] + "…"
        if c:
            lines.append(f"{role}：{c}")
    dialogue = "\n".join(lines)[:12000]
    if not dialogue:
        return prev_summary or None
    prompt = (
        "请把以下对话整理成不超过 300 字的摘要，保留：关键事实、用户的偏好与决定、"
        "已创建的待办/笔记、未解决的问题。直接输出摘要正文。\n"
        + (f"\n[已有前情摘要，请融合更新]\n{prev_summary}\n" if prev_summary else "")
        + f"\n[新增对话]\n{dialogue}"
    )
    try:
        model = build_model(max_tokens=800)
        resp = await model.ainvoke([HumanMessage(content=prompt)])
        text = _chunk_text(resp.content).strip()
        return text or None
    except Exception as e:  # noqa: BLE001
        logger.warning("[agent] 会话摘要生成失败（本次跳过）：%s", e)
        return None


async def compact_session(session_id: int) -> None:
    """后台任务：把滑出上下文窗口的旧消息滚动摘要进会话。失败静默（下次再试）。"""
    try:
        async with SessionLocal() as db:
            session = await db.get(ChatSession, session_id)
            if session is None:
                return
            msgs = (
                await db.scalars(
                    select(ChatMessage)
                    .where(ChatMessage.session_id == session_id)
                    .order_by(ChatMessage.id)
                    .limit(500)
                )
            ).all()
            window = pick_tail_by_budget(msgs)
            if not window:
                return
            window_first_id = window[0].id
            until = session.summary_until_id or 0
            overflow = [m for m in msgs if until < m.id < window_first_id]
            if len(overflow) < SUMMARY_MIN_NEW:
                return
            summary = await summarize_messages(
                session.summary or "",
                [{"role": m.role, "content": m.content} for m in overflow],
            )
            if summary:
                session.summary = summary
                session.summary_until_id = overflow[-1].id
                await db.commit()
                logger.info("[agent] 会话 #%s 摘要已更新（覆盖 %d 条旧消息）", session_id, len(overflow))
    except Exception as e:  # noqa: BLE001
        logger.warning("[agent] 会话压实任务失败：%s", e)


_agent = None


def build_model(max_tokens: int | None = None):
    """按运行时配置的协议构建聊天模型（openai / openai_responses / anthropic）。"""
    cfg = runtime_config.chat()
    extra: dict = {"max_tokens": max_tokens} if max_tokens else {}
    if cfg.protocol == "anthropic":
        return ChatAnthropic(
            model=cfg.model,
            api_key=cfg.api_key,
            base_url=cfg.base_url or None,
            streaming=True,
            **extra,
        )
    return ChatOpenAI(
        model=cfg.model,
        api_key=cfg.api_key,
        base_url=cfg.base_url or None,
        streaming=True,
        use_responses_api=(cfg.protocol == "openai_responses"),
        **extra,
    )


def reset_agent() -> None:
    """配置变更后重置单例，下次对话按新配置重建。"""
    global _agent
    _agent = None


def get_agent():
    """懒加载单例：构建 deepagents 智能体（模型按运行时配置）。"""
    global _agent
    if _agent is None:
        _agent = create_deep_agent(
            model=build_model(),
            tools=[
                search_knowledge,
                web_search,
                fetch_url,
                get_current_time,
                create_todo,
                create_note,
                remember,
                recall_memories,
                *WORKBENCH_TOOLS,
            ],
            system_prompt=SYSTEM_PROMPT,
        )
    return _agent


def to_lc_messages(messages: list[dict], system_notes: list[str] | None = None) -> list:
    """OpenAI 风格的 role/content 转成 LangChain 消息。
    system_notes：动态背景信息（长期记忆 / 会话摘要），放在最前作为附加系统消息。"""
    out = [SystemMessage(content=note) for note in (system_notes or [])]
    for m in messages:
        if m["role"] == "user":
            out.append(HumanMessage(content=m["content"]))
        elif m["role"] == "assistant":
            out.append(AIMessage(content=m["content"]))
    return out


def _chunk_text(content) -> str:
    """提取 chunk 里的文本。content 可能是 str，也可能是内容块列表
    （OpenAI Responses / 多模态格式：[{'type': 'text', 'text': ...}]）。"""
    if isinstance(content, str):
        return content
    if isinstance(content, list):
        return "".join(
            b.get("text", "") for b in content if isinstance(b, dict) and b.get("type") == "text"
        )
    return ""


def _top_level_model_chunk(msg, meta: dict) -> bool:
    """只透出 model 节点的 AIMessageChunk（工具调用参数流除外）。

    未配置子代理时图里只有 model/tools 两个业务节点，按节点名过滤即可；
    若以后加了 subagents，需要改用 tags/namespace 更细的判别。
    """
    if not isinstance(msg, AIMessageChunk) or msg.tool_call_chunks:
        return False
    return meta.get("langgraph_node") == "model"


def _tool_events(update: dict) -> list[dict]:
    """从 updates 模式的节点更新里提取工具起止事件。"""
    events = []
    for value in (update or {}).values():
        if not isinstance(value, dict):
            continue
        for msg in value.get("messages", []):
            if isinstance(msg, AIMessage):
                for tc in msg.tool_calls or []:
                    events.append({"tool": {"name": tc.get("name", ""), "phase": "start"}})
            elif isinstance(msg, ToolMessage):
                events.append({"tool": {"name": msg.name or "", "phase": "end"}})
    return events


async def stream_agent(
    messages: list[dict], system_notes: list[str] | None = None
) -> AsyncIterator[dict]:
    """运行智能体，产出 {delta: str} 或 {tool: {name, phase}} 事件。
    system_notes 会作为附加系统消息注入（长期记忆 / 会话滚动摘要）。"""
    lc_messages = to_lc_messages(messages, system_notes)
    try:
        agent = get_agent()
        async for mode, payload in agent.astream(
            {"messages": lc_messages}, stream_mode=["messages", "updates"]
        ):
            if mode == "messages":
                msg, meta = payload
                if _top_level_model_chunk(msg, meta):
                    text = _chunk_text(msg.content)
                    if text:
                        yield {"delta": text}
            elif mode == "updates":
                for event in _tool_events(payload):
                    yield event
    except AIError:
        raise
    except Exception as e:  # 网络、鉴权、模型不存在等统一转成可读信息
        logger.warning("[agent] 智能体运行失败：%s", e)
        raise AIError(f"调用 AI 服务失败：{e}") from e
