import asyncio

from fastapi.testclient import TestClient
from sqlalchemy import text

from backend.db import make_engine
from backend.main import create_app
from backend.tables import metadata


def test_app_starts(client):
    reply = client.get("/openapi.json")
    assert reply.status_code == 200
    assert reply.json()["info"]["title"] == "Accountable"


def test_data_is_kept_after_restart(db_file):
    with TestClient(create_app(db_file)) as first:
        org_id = first.post("/api/organizations", json={"name": "Kept Ltd"}).json()["id"]
    with TestClient(create_app(db_file)) as second:
        assert second.get(f"/api/organizations/{org_id}").json()["name"] == "Kept Ltd"


def test_foreign_keys_are_on(db_file):
    engine = make_engine(db_file)
    for _ in range(2):
        with engine.connect() as conn:
            assert conn.execute(text("PRAGMA foreign_keys")).scalar_one() == 1
    engine.dispose()


def test_new_database_is_created_and_filled_with_sample_data(db_file):
    with TestClient(create_app(db_file)) as c:
        assert len(c.get("/api/organizations").json()) > 10
        assert len(c.get("/api/deals").json()) > 20


def test_existing_data_is_not_replaced_on_start(db_file):
    with TestClient(create_app(db_file)) as first:
        org_id = first.post("/api/organizations", json={"name": "Mine"}).json()["id"]
        count = len(first.get("/api/organizations").json())
    with TestClient(create_app(db_file)) as second:
        assert len(second.get("/api/organizations").json()) == count
        assert second.get(f"/api/organizations/{org_id}").json()["name"] == "Mine"


def test_a_save_is_committed_before_the_reply_is_sent(db_file):
    # TestClient waits for the whole request, so this talks to the app directly and looks the moment the reply ends.
    app = create_app(db_file)
    metadata.create_all(app.state.engine)
    seen = []

    async def receive():
        return {"type": "http.request", "body": b'{"name": "Acme"}', "more_body": False}

    async def send(message):
        if message["type"] == "http.response.body" and not message.get("more_body"):
            with app.state.engine.connect() as conn:
                seen.append(conn.execute(text("select count(*) from organizations")).scalar())

    scope = {
        "type": "http",
        "method": "POST",
        "path": "/api/organizations",
        "raw_path": b"/api/organizations",
        "query_string": b"",
        "headers": [(b"content-type", b"application/json"), (b"host", b"test")],
        "http_version": "1.1",
        "scheme": "http",
        "server": ("127.0.0.1", 80),
        "client": ("127.0.0.1", 1),
        "root_path": "",
    }
    asyncio.run(app(scope, receive, send))
    assert seen == [1]
