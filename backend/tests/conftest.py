from datetime import date, datetime

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import delete

from backend import clock
from backend.main import create_app
from backend.tables import metadata

TODAY = date(2026, 11, 23)
NOW = datetime(2026, 11, 23, 10, 30)


@pytest.fixture(autouse=True)
def fixed_clock(monkeypatch):
    monkeypatch.setattr(clock, "today", lambda: TODAY)
    monkeypatch.setattr(clock, "now", lambda: NOW)


@pytest.fixture
def db_file(tmp_path):
    return tmp_path / "test.db"


@pytest.fixture
def client(db_file):
    """An app on its own database, emptied of the sample data it loads on start."""
    app = create_app(db_file)
    with TestClient(app) as c:
        with app.state.engine.begin() as conn:
            for table in reversed(metadata.sorted_tables):
                conn.execute(delete(table))
        yield c


class Maker:
    """Adds records through the API, with sensible defaults."""

    def __init__(self, client):
        self.client = client

    def _post(self, path, body):
        reply = self.client.post(path, json=body)
        assert reply.status_code == 201, reply.text
        return reply.json()

    def org(self, **fields):
        return self._post("/api/organizations", {"name": "Northwind Logistics", **fields})

    def contact(self, **fields):
        return self._post("/api/contacts", {"name": "Dana Reyes", **fields})

    def deal(self, organization_id, **fields):
        body = {
            "name": "Fleet tracking rollout",
            "organization_id": organization_id,
            "stage": "new",
            "value": 10000,
            "close_date": "2027-01-15",
            **fields,
        }
        return self._post("/api/deals", body)

    def activity(self, **fields):
        body = {"type": "note", "description": "Spoke about pricing", "occurred_at": "2026-11-20T09:00:00", **fields}
        return self._post("/api/activities", body)


@pytest.fixture
def make(client):
    return Maker(client)
