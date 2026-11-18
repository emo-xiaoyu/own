"""盲盒 /mine 历史接口：按匿名 client_key 汇总每只精灵的抽卡次数。"""

async def test_mine_empty(client):
    resp = await client.get("/api/blindbox/mine", headers={"X-Client-Key": "nobody"})
    assert resp.status_code == 200
    assert resp.json() == {"items": []}


async def test_mine_counts_draws(client):
    key = {"X-Client-Key": "trainer-1"}
    for _ in range(3):
        first = await client.post("/api/blindbox/draw", json={"client_key": "trainer-1"}, headers=key)
        assert first.status_code == 200

    mine = await client.get("/api/blindbox/mine", headers=key)
    assert mine.status_code == 200
    items = mine.json()["items"]
    # 三袋四张 → 共 12 条记录
    total = sum(item["draws"] for item in items)
    assert total == 12
    for item in items:
        assert item["draws"] >= 1
        assert item["first_at"]


async def test_mine_isolated_by_client_key(client):
    await client.post("/api/blindbox/draw", json={"client_key": "a"}, headers={"X-Client-Key": "a"})
    mine_a = (await client.get("/api/blindbox/mine", headers={"X-Client-Key": "a"})).json()
    mine_b = (await client.get("/api/blindbox/mine", headers={"X-Client-Key": "b"})).json()
    assert sum(i["draws"] for i in mine_a["items"]) == 4
    assert mine_b["items"] == []
