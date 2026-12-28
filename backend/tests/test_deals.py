import pytest
from conftest import NOW, TODAY


def column(client, stage):
    return [d["id"] for d in client.get("/api/deals").json() if d["stage"] == stage]


def positions(client, stage):
    return [d["position"] for d in client.get("/api/deals").json() if d["stage"] == stage]


def timeline(client, deal_id):
    return [a["description"] for a in client.get(f"/api/deals/{deal_id}/timeline").json()]


def status_of(client, contact_id):
    return client.get(f"/api/contacts/{contact_id}").json()["status"]


def test_organization_is_required(client):
    reply = client.post("/api/deals", json={"name": "X", "stage": "new", "value": 1, "close_date": "2027-01-01"})
    assert reply.status_code == 422
    assert reply.json()["detail"] == "organization_id: this field is required"


def test_new_deal_refuses_null_probability(client, make):
    body = {
        "name": "X",
        "organization_id": make.org()["id"],
        "stage": "new",
        "value": 1,
        "close_date": "2027-01-01",
        "probability": None,
    }
    reply = client.post("/api/deals", json=body)
    assert reply.status_code == 422
    assert reply.json()["detail"].startswith("probability:")


@pytest.mark.parametrize("field", ["name", "organization_id", "stage", "value", "probability", "close_date"])
def test_edit_refuses_null(client, make, field):
    deal = make.deal(make.org()["id"])
    reply = client.patch(f"/api/deals/{deal['id']}", json={field: None})
    assert reply.status_code == 422
    assert reply.json()["detail"].startswith(f"{field}:")


def test_edit_can_clear_the_main_contact(client, make):
    deal = make.deal(make.org()["id"], contact_id=make.contact()["id"])
    reply = client.patch(f"/api/deals/{deal['id']}", json={"contact_id": None})
    assert reply.status_code == 200
    assert reply.json()["contact"] is None


def test_new_deal_goes_to_top_of_its_column(client, make):
    org = make.org()
    first = make.deal(org["id"])
    second = make.deal(org["id"])
    assert column(client, "new") == [second["id"], first["id"]]
    assert positions(client, "new") == [0, 1]


def test_new_deal_gets_added_at_entry(client, make):
    deal = make.deal(make.org()["id"], stage="proposal")
    assert deal["probability"] == 50
    entries = client.get(f"/api/deals/{deal['id']}/timeline").json()
    assert [(e["type"], e["description"]) for e in entries] == [("stage", "Added at Proposal")]
    assert entries[0]["occurred_at"] == NOW.isoformat()


def test_new_deal_at_won_makes_main_contact_customer(client, make):
    contact = make.contact()
    make.deal(make.org()["id"], stage="won", contact_id=contact["id"])
    assert status_of(client, contact["id"]) == "customer"


def test_probability_set_by_hand_is_kept_until_stage_changes(client, make):
    deal = make.deal(make.org()["id"], stage="proposal")
    client.patch(f"/api/deals/{deal['id']}", json={"probability": 35})
    assert client.get(f"/api/deals/{deal['id']}").json()["probability"] == 35
    client.patch(f"/api/deals/{deal['id']}", json={"name": "Renamed"})
    assert client.get(f"/api/deals/{deal['id']}").json()["probability"] == 35
    client.post(f"/api/deals/{deal['id']}/move", json={"stage": "negotiation", "index": 0})
    assert client.get(f"/api/deals/{deal['id']}").json()["probability"] == 75


def test_move_applies_stage_rules_and_adds_entry_at_now(client, make):
    deal = make.deal(make.org()["id"], stage="proposal")
    reply = client.post(f"/api/deals/{deal['id']}/move", json={"stage": "won", "index": 0})
    assert reply.status_code == 200
    moved = reply.json()
    assert (moved["stage"], moved["probability"], moved["close_date"]) == ("won", 100, TODAY.isoformat())
    entries = client.get(f"/api/deals/{deal['id']}/timeline").json()
    assert entries[0]["description"] == "Moved from Proposal to Won"
    assert entries[0]["occurred_at"] == NOW.isoformat()


def test_won_deal_makes_main_contact_customer(client, make):
    contact = make.contact(status="qualified")
    deal = make.deal(make.org()["id"], contact_id=contact["id"])
    assert status_of(client, contact["id"]) == "qualified"
    client.post(f"/api/deals/{deal['id']}/move", json={"stage": "won", "index": 0})
    assert status_of(client, contact["id"]) == "customer"


def test_new_main_contact_on_won_deal_becomes_customer(client, make):
    deal = make.deal(make.org()["id"], stage="won", close_date="2026-11-01")
    contact = make.contact()
    client.patch(f"/api/deals/{deal['id']}", json={"contact_id": contact["id"]})
    assert status_of(client, contact["id"]) == "customer"


def test_back_from_won_keeps_close_date_and_customer(client, make):
    contact = make.contact()
    deal = make.deal(make.org()["id"], stage="won", close_date="2026-10-01", contact_id=contact["id"])
    client.post(f"/api/deals/{deal['id']}/move", json={"stage": "negotiation", "index": 0})
    back = client.get(f"/api/deals/{deal['id']}").json()
    assert (back["stage"], back["close_date"], back["probability"]) == ("negotiation", "2026-10-01", 75)
    assert status_of(client, contact["id"]) == "customer"


def test_move_within_column_changes_only_positions_and_adds_no_entry(client, make):
    org = make.org()
    a, b, c = (make.deal(org["id"]) for _ in range(3))
    assert column(client, "new") == [c["id"], b["id"], a["id"]]

    client.post(f"/api/deals/{c['id']}/move", json={"stage": "new", "index": 2})

    assert column(client, "new") == [b["id"], a["id"], c["id"]]
    assert positions(client, "new") == [0, 1, 2]
    assert timeline(client, c["id"]) == ["Added at New"]


def test_move_to_other_column_renumbers_both_columns_without_gaps(client, make):
    org = make.org()
    n1, n2, n3 = (make.deal(org["id"]) for _ in range(3))
    q1, q2 = (make.deal(org["id"], stage="qualified") for _ in range(2))

    client.post(f"/api/deals/{n2['id']}/move", json={"stage": "qualified", "index": 1})

    assert column(client, "new") == [n3["id"], n1["id"]]
    assert positions(client, "new") == [0, 1]
    assert column(client, "qualified") == [q2["id"], n2["id"], q1["id"]]
    assert positions(client, "qualified") == [0, 1, 2]


def test_stage_change_in_form_puts_deal_at_top_of_new_column(client, make):
    org = make.org()
    q1 = make.deal(org["id"], stage="qualified")
    n1, n2 = make.deal(org["id"]), make.deal(org["id"])

    client.patch(f"/api/deals/{n1['id']}", json={"stage": "qualified"})

    assert column(client, "qualified") == [n1["id"], q1["id"]]
    assert column(client, "new") == [n2["id"]]
    assert positions(client, "new") == [0]


def test_delete_removes_its_activities_including_stage_entries(client, make):
    deal = make.deal(make.org()["id"])
    note = make.activity(deal_id=deal["id"])
    assert client.get(f"/api/deals/{deal['id']}").json()["activity_count"] == 2

    assert client.delete(f"/api/deals/{deal['id']}").status_code == 204

    assert client.get(f"/api/deals/{deal['id']}").status_code == 404
    assert client.patch(f"/api/activities/{note['id']}", json={"done": True}).status_code == 404
