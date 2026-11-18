"""每日名言：自动生成、上限 5 条、集满后循环轮换、AI 失败兜底。"""

from app.services import quote_service
from app.services.ai_service import AIError


def _install_counter_ai(monkeypatch, quotes):
    """把 AI 生成替换成顺序吐出 quotes 的桩。"""
    state = {"i": 0}

    async def fake(existing):
        q = quotes[state["i"] % len(quotes)]
        state["i"] += 1
        return q

    monkeypatch.setattr(quote_service, "generate_quote_ai", fake)


async def test_first_visit_generates_one(client, monkeypatch):
    _install_counter_ai(monkeypatch, [("今天也要好好长大。", "暖房园丁")])
    resp = await client.get("/api/quotes/today")
    assert resp.status_code == 200
    body = resp.json()
    assert body["content"] == "今天也要好好长大。"
    assert body["source"] == "暖房园丁"
    assert body["seq"] == 1
    assert body["total"] == 1
    assert body["cycling"] is False
    assert body["from_ai"] is True


async def test_refresh_up_to_five_then_cycles(client, monkeypatch):
    quotes = [(f"第{n}条测试名言", "暖房园丁") for n in range(1, 6)]
    _install_counter_ai(monkeypatch, quotes)

    # 生成满 5 条
    await client.get("/api/quotes/today")
    for expected_seq in range(2, 6):
        resp = await client.post("/api/quotes/refresh")
        assert resp.status_code == 200
        body = resp.json()
        assert body["seq"] == expected_seq
        assert body["total"] == expected_seq
        assert body["cycling"] is (expected_seq == 5)

    # 第 6 次刷新：不新增，指针循环 5→1→2…
    for expected_seq in (1, 2):
        resp = await client.post("/api/quotes/refresh")
        body = resp.json()
        assert body["total"] == 5
        assert body["cycling"] is True
        assert body["seq"] == expected_seq
        assert body["content"] == f"第{expected_seq}条测试名言"


async def test_today_after_full_cycle_still_five(client, monkeypatch):
    _install_counter_ai(monkeypatch, [("唯一名言", "测试")])
    await client.get("/api/quotes/today")
    for _ in range(6):
        await client.post("/api/quotes/refresh")
    # 再 GET 一次：仍是 5 条，展示当前指针
    resp = await client.get("/api/quotes/today")
    body = resp.json()
    assert body["total"] == 5
    assert body["cycling"] is True


async def test_ai_failure_falls_back_to_pool(client, monkeypatch):
    async def broken(existing):
        raise AIError("未配置")

    monkeypatch.setattr(quote_service, "generate_quote_ai", broken)
    resp = await client.get("/api/quotes/today")
    assert resp.status_code == 200
    body = resp.json()
    assert body["content"]
    assert body["from_ai"] is False
    # 兜底语料也有出处
    assert body["source"]


async def test_fallback_avoids_duplicates_within_day(client, monkeypatch):
    async def broken(existing):
        raise AIError("挂了")

    monkeypatch.setattr(quote_service, "generate_quote_ai", broken)
    seen = set()
    await client.get("/api/quotes/today")
    seen.add((await client.get("/api/quotes/today")).json()["content"])
    for _ in range(4):
        body = (await client.post("/api/quotes/refresh")).json()
        seen.add(body["content"])
    # 5 条兜底语料互不重复（语料池远大于 5）
    assert len(seen) == 5


def test_parse_tolerates_formats():
    assert quote_service._parse("生活明朗，万物可爱｜佚名") == ("生活明朗，万物可爱", "佚名")
    assert quote_service._parse('"但行好事，莫问前程。" —— 《增广贤文》')[:1] == ("但行好事，莫问前程。",)
    assert quote_service._parse("没有分隔符的一句话")[0] == "没有分隔符的一句话"
