async def test_notes_require_auth(client):
    resp = await client.get("/api/notes")
    assert resp.status_code == 401


async def test_note_crud(client, auth_headers):
    # 创建
    resp = await client.post(
        "/api/notes",
        json={"title": "第一篇笔记", "content_md": "# 内容", "tags": ["test"]},
        headers=auth_headers,
    )
    assert resp.status_code == 201
    note = resp.json()
    assert note["title"] == "第一篇笔记"
    assert note["tags"] == ["test"]

    # 列表
    resp = await client.get("/api/notes", headers=auth_headers)
    assert resp.status_code == 200
    assert len(resp.json()) == 1

    # 更新（置顶 + 改标题）
    resp = await client.put(
        f"/api/notes/{note['id']}",
        json={"title": "改过的标题", "pinned": True},
        headers=auth_headers,
    )
    assert resp.status_code == 200
    assert resp.json()["title"] == "改过的标题"
    assert resp.json()["pinned"] is True

    # 删除
    resp = await client.delete(f"/api/notes/{note['id']}", headers=auth_headers)
    assert resp.status_code == 204
    resp = await client.get("/api/notes", headers=auth_headers)
    assert resp.json() == []


async def test_note_search(client, auth_headers):
    await client.post(
        "/api/notes", json={"title": "Python 笔记", "content_md": "asyncio 用法"},
        headers=auth_headers,
    )
    await client.post(
        "/api/notes", json={"title": "日记", "content_md": "今天天气不错"},
        headers=auth_headers,
    )
    resp = await client.get("/api/notes", params={"q": "asyncio"}, headers=auth_headers)
    assert resp.status_code == 200
    assert len(resp.json()) == 1
    assert resp.json()[0]["title"] == "Python 笔记"

    resp = await client.get("/api/notes", params={"q": "不存在"}, headers=auth_headers)
    assert resp.json() == []


async def test_update_missing_note_returns_404(client, auth_headers):
    resp = await client.put(
        "/api/notes/999", json={"title": "x"}, headers=auth_headers
    )
    assert resp.status_code == 404


async def test_public_notes_visibility(client, auth_headers):
    # 一篇公开、一篇私人
    resp = await client.post(
        "/api/notes", json={"title": "公开笔记", "content_md": "hi", "is_public": True},
        headers=auth_headers,
    )
    public_id = resp.json()["id"]
    resp = await client.post(
        "/api/notes", json={"title": "私人笔记", "content_md": "secret"},
        headers=auth_headers,
    )
    private_id = resp.json()["id"]

    # 未登录：公开列表只见公开笔记
    resp = await client.get("/api/notes/public")
    titles = [n["title"] for n in resp.json()]
    assert titles == ["公开笔记"]

    # 未登录：公开笔记可读、私人笔记 404
    assert (await client.get(f"/api/notes/public/{public_id}")).status_code == 200
    assert (await client.get(f"/api/notes/public/{private_id}")).status_code == 404

    # 私人接口（登录）不受影响，且带 is_public 字段
    resp = await client.get("/api/notes", headers=auth_headers)
    assert len(resp.json()) == 2
    assert {n["is_public"] for n in resp.json()} == {True, False}

    # 切换为私人后，公开接口立即不可见
    await client.put(f"/api/notes/{public_id}", json={"is_public": False}, headers=auth_headers)
    assert (await client.get("/api/notes/public")).json() == []
    assert (await client.get(f"/api/notes/public/{public_id}")).status_code == 404
