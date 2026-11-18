from datetime import datetime, timedelta, timezone


async def test_todo_crud(client, auth_headers):
    resp = await client.post(
        "/api/todos",
        json={"title": "写周报", "priority": 2},
        headers=auth_headers,
    )
    assert resp.status_code == 201
    todo = resp.json()
    assert todo["done"] is False
    assert todo["priority"] == 2

    resp = await client.get("/api/todos", headers=auth_headers)
    assert len(resp.json()) == 1

    # 完成后记录 done_at
    resp = await client.put(
        f"/api/todos/{todo['id']}", json={"done": True}, headers=auth_headers
    )
    assert resp.status_code == 200
    assert resp.json()["done"] is True
    assert resp.json()["done_at"] is not None

    # 取消完成则清空
    resp = await client.put(
        f"/api/todos/{todo['id']}", json={"done": False}, headers=auth_headers
    )
    assert resp.json()["done_at"] is None

    resp = await client.delete(f"/api/todos/{todo['id']}", headers=auth_headers)
    assert resp.status_code == 204


async def test_todo_ordering_undone_first(client, auth_headers):
    await client.post("/api/todos", json={"title": "已完成的事"}, headers=auth_headers)
    resp = await client.get("/api/todos", headers=auth_headers)
    done_id = resp.json()[0]["id"]
    await client.put(f"/api/todos/{done_id}", json={"done": True}, headers=auth_headers)

    await client.post(
        "/api/todos", json={"title": "未完成的事", "priority": 1}, headers=auth_headers
    )
    resp = await client.get("/api/todos", headers=auth_headers)
    titles = [t["title"] for t in resp.json()]
    assert titles[0] == "未完成的事"


async def test_todo_done_filter(client, auth_headers):
    resp = await client.post("/api/todos", json={"title": "A"}, headers=auth_headers)
    await client.put(f"/api/todos/{resp.json()['id']}", json={"done": True}, headers=auth_headers)
    await client.post("/api/todos", json={"title": "B"}, headers=auth_headers)

    resp = await client.get("/api/todos", params={"done": True}, headers=auth_headers)
    assert [t["title"] for t in resp.json()] == ["A"]
    resp = await client.get("/api/todos", params={"done": False}, headers=auth_headers)
    assert [t["title"] for t in resp.json()] == ["B"]


async def test_todo_due_date_roundtrip(client, auth_headers):
    due = (datetime.now(timezone.utc) + timedelta(days=3)).isoformat()
    resp = await client.post(
        "/api/todos", json={"title": "有截止日", "due_date": due}, headers=auth_headers
    )
    assert resp.status_code == 201
    assert resp.json()["due_date"] is not None


async def test_todos_require_auth(client):
    resp = await client.get("/api/todos")
    assert resp.status_code == 401
