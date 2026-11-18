async def _create(client, headers, title, status="published", **extra):
    payload = {"title": title, "status": status, "content_md": f"## {title}", **extra}
    return await client.post("/api/posts", json=payload, headers=headers)


async def test_public_list_only_published(client, auth_headers):
    await _create(client, auth_headers, "已发布文章", status="published")
    await _create(client, auth_headers, "草稿文章", status="draft")

    resp = await client.get("/api/posts")
    assert resp.status_code == 200
    titles = [p["title"] for p in resp.json()]
    assert titles == ["已发布文章"]


async def test_include_drafts_requires_auth(client, auth_headers):
    resp = await client.get("/api/posts", params={"include_drafts": True})
    assert resp.status_code == 401

    resp = await client.get(
        "/api/posts", params={"include_drafts": True}, headers=auth_headers
    )
    assert resp.status_code == 200
    assert len(resp.json()) == 0


async def test_post_crud_and_slug(client, auth_headers):
    resp = await _create(client, auth_headers, "Hello World 你好")
    assert resp.status_code == 201
    post = resp.json()
    assert post["slug"] == "hello-world-你好"
    assert post["published_at"] is not None

    # 同名文章 slug 自动去重
    resp2 = await _create(client, auth_headers, "Hello World 你好")
    assert resp2.json()["slug"] == "hello-world-你好-2"

    # 公开详情
    resp = await client.get(f"/api/posts/{post['slug']}")
    assert resp.status_code == 200

    # 草稿对外不可见
    resp = await _create(client, auth_headers, "私密草稿", status="draft")
    draft = resp.json()
    resp = await client.get(f"/api/posts/{draft['slug']}")
    assert resp.status_code == 404
    # 登录后可见
    resp = await client.get(f"/api/posts/{draft['slug']}", headers=auth_headers)
    assert resp.status_code == 200

    # 更新为发布后补 published_at
    resp = await client.put(
        f"/api/posts/{draft['id']}", json={"status": "published"}, headers=auth_headers
    )
    assert resp.json()["published_at"] is not None

    # 删除
    resp = await client.delete(f"/api/posts/{post['id']}", headers=auth_headers)
    assert resp.status_code == 204


async def test_post_requires_auth(client):
    resp = await client.post("/api/posts", json={"title": "x"})
    assert resp.status_code == 401


async def test_tag_filter(client, auth_headers):
    await _create(client, auth_headers, "Go 文章", tags=["golang", "dev"])
    await _create(client, auth_headers, "Rust 文章", tags=["rust"])
    resp = await client.get("/api/posts", params={"tag": "golang"})
    assert [p["title"] for p in resp.json()] == ["Go 文章"]
