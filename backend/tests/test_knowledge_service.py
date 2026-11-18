"""知识库服务测试：切片纯函数 + 守卫逻辑（向量库本身需要 PG，只测不触库的部分）。"""

from types import SimpleNamespace

from app.services import agent_service, knowledge_service


# ---------- 切片 ----------

def test_chunk_content_splits_by_markdown_headers():
    md = "# 主题\n\n## 第一节\n" + "甲" * 30 + "\n\n## 第二节\n" + "乙" * 30
    docs = knowledge_service.chunk_content("note", 1, "我的笔记", md, ["日记"])
    assert len(docs) >= 2
    # 每块都带标题与标签上下文
    for d in docs:
        assert d.page_content.startswith("# 我的笔记\n标签: 日记\n")
        assert d.metadata == {"kind": "note", "ref_id": 1, "title": "我的笔记"}


def test_chunk_content_long_section_recursive_split():
    md = "## 长节\n" + "字" * 3000  # 单个小节超长，应被递归切成多块
    docs = knowledge_service.chunk_content("note", 2, "长文", md, None)
    assert len(docs) > 1
    assert all(len(d.page_content) <= knowledge_service.CHUNK_SIZE + 100 for d in docs)


def test_chunk_content_empty_falls_back_to_title():
    docs = knowledge_service.chunk_content("note", 3, "只有标题", "  ", [])
    assert len(docs) == 1
    assert "只有标题" in docs[0].page_content
    assert docs[0].metadata["kind"] == "note"


def test_chunk_content_post_summary_prepended():
    docs = knowledge_service.chunk_content("post", 7, "文章", "正文", ["tech"], summary="摘要一句话")
    assert "摘要一句话" in docs[0].page_content
    assert docs[0].metadata["kind"] == "post"


def test_chunk_content_respects_chunk_size():
    md = "# t\n\n## a\n" + "内容" * 2000  # 4000 字
    docs = knowledge_service.chunk_content("note", 4, "t", md, [])
    assert len(docs) >= 4000 / knowledge_service.CHUNK_SIZE


# ---------- 文章入库判定 ----------

def test_should_index_post_only_published():
    published = SimpleNamespace(status="published")
    draft = SimpleNamespace(status="draft")
    assert knowledge_service.should_index_post(published) is True
    assert knowledge_service.should_index_post(draft) is False


# ---------- 守卫：未配置 embedding / SQLite 环境下优雅跳过 ----------

async def test_guards_when_embedding_not_configured(monkeypatch):
    monkeypatch.setattr(knowledge_service.settings, "embedding_api_key", "")
    note = SimpleNamespace(id=1, title="t", content_md="c", tags=[])

    # 不抛异常即为通过（内部直接 return）
    await knowledge_service.index_note_safe(note)
    await knowledge_service.index_post_safe(SimpleNamespace(id=1, status="published", title="t", content_md="c", tags=[], summary=""))
    await knowledge_service.remove_note_safe(1)
    assert "未配置" in await knowledge_service.search("任意查询")


async def test_reindex_all_unavailable(monkeypatch):
    monkeypatch.setattr(knowledge_service.settings, "embedding_api_key", "")
    # 不可用时不需要真实 db 对象，直接返回全零计数
    result = await knowledge_service.reindex_all(db=None)
    assert result == {"available": False, "notes": 0, "posts": 0, "chunks": 0, "errors": 0}


# ---------- 智能体消息转换 ----------

def test_to_lc_messages_filters_system_and_maps_roles():
    messages = [
        {"role": "system", "content": "系统提示"},
        {"role": "user", "content": "你好"},
        {"role": "assistant", "content": "你好呀"},
    ]
    lc = agent_service.to_lc_messages(messages)
    assert len(lc) == 2
    assert lc[0].content == "你好"
    assert lc[1].content == "你好呀"


# ---------- 智能体流过滤（线上真实事件形状回归） ----------

def test_chunk_text_extracts_from_str_and_content_blocks():
    # OpenAI Responses 协议返回内容块列表而非纯字符串
    assert agent_service._chunk_text("hello") == "hello"
    assert (
        agent_service._chunk_text([{"type": "text", "text": "收", "index": 0}, {"type": "text", "text": "到", "index": 0}])
        == "收到"
    )
    # 非 text 块（如 reasoning）不进入回复
    assert agent_service._chunk_text([{"type": "text", "text": "a"}, {"type": "reasoning", "text": "R"}]) == "a"
    assert agent_service._chunk_text([]) == ""
    assert agent_service._chunk_text(None) == ""


def test_top_level_model_chunk_accepts_nonempty_namespace():
    # 线上实测（langgraph 1.2）：顶层 model 节点的 checkpoint_ns 形如 'model:<uuid>'，非空
    from langchain_core.messages import AIMessageChunk

    chunk = AIMessageChunk(content=[{"type": "text", "text": "hi", "index": 0}])
    meta = {"langgraph_node": "model", "langgraph_checkpoint_ns": "model:57142295-5f75"}
    assert agent_service._top_level_model_chunk(chunk, meta) is True


def test_top_level_model_chunk_rejects_tool_args_and_other_nodes():
    from langchain_core.messages import AIMessageChunk

    tc_chunk = AIMessageChunk(
        content="",
        tool_call_chunks=[{"name": "search_knowledge", "args": "", "id": "1", "index": 0}],
    )
    assert agent_service._top_level_model_chunk(tc_chunk, {"langgraph_node": "model"}) is False
    assert agent_service._top_level_model_chunk(AIMessageChunk(content="x"), {"langgraph_node": "tools"}) is False
