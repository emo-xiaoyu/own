"""web_search 多服务商调度（离线单元测试，不打真实接口）。"""

import pytest

from app.core.config import settings
from app.services.agent_service import _format_refs, _search_provider_chain, web_search


def test_provider_chain_order_and_dedupe(monkeypatch):
    monkeypatch.setattr(settings, "agent_web_search_enabled", True)
    monkeypatch.setattr(settings, "agent_web_search_providers", "baidu, zhipu, baidu, x")
    assert _search_provider_chain() == ["baidu", "zhipu", "x"]


def test_provider_chain_disabled(monkeypatch):
    monkeypatch.setattr(settings, "agent_web_search_enabled", False)
    assert _search_provider_chain() == []


def test_format_refs_baidu_shape():
    refs = [
        {
            "id": 1,
            "title": "标题A",
            "url": "https://a.com",
            "date": "2026-11-12 10:00:00",
            "content": "摘要" * 300,  # 超长，应截断
        },
        {"id": 2, "title": "标题B", "url": "https://b.com", "content": "短摘要"},
    ]
    out = _format_refs(refs, 5)
    assert "1. 标题A（2026-11-12 10:00:00）" in out
    assert "https://a.com" in out
    assert "…" in out  # 长摘要被截断
    assert "2. 标题B" in out


def test_format_refs_zhipu_shape():
    refs = [{"title": "T", "link": "https://z.cn", "content": "c"}]
    out = _format_refs(refs, 5)
    assert "https://z.cn" in out and "c" in out


async def test_web_search_reports_unconfigured_without_network(monkeypatch):
    """providers 配了 baidu 但没 key：应返回可读的问题清单，而不是抛异常。"""
    monkeypatch.setattr(settings, "agent_web_search_enabled", True)
    monkeypatch.setattr(settings, "agent_web_search_providers", "baidu")
    monkeypatch.setattr(settings, "agent_web_search_baidu_api_key", "")
    out = await web_search.ainvoke({"query": "测试"})
    assert "未配置 AGENT_WEB_SEARCH_BAIDU_API_KEY" in out
