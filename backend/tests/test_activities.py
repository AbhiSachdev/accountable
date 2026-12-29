import pytest


def descriptions(client, path):
    return [a["description"] for a in client.get(path).json()]


def test_log_on_contact_and_on_deal(client, make):
    contact = make.contact()
    deal = make.deal(make.org()["id"])
    on_contact = make.activity(contact_id=contact["id"], type="call", follow_up_date="2026-11-25")
    on_deal = make.activity(deal_id=deal["id"], type="email")
    assert on_contact["contact"] == {"id": contact["id"], "name": "Dana Reyes"}
    assert on_contact["deal"] is None
    assert on_contact["follow_up_date"] == "2026-11-25"
    assert on_contact["done"] is False
    assert on_deal["deal"] == {"id": deal["id"], "name": "Fleet tracking rollout"}


def test_needs_exactly_one_of_contact_or_deal(client, make):
    contact = make.contact()
    deal = make.deal(make.org()["id"])
    body = {"type": "note", "description": "x", "occurred_at": "2026-11-20T09:00:00"}
    assert client.post("/api/activities", json=body).status_code == 422
    both = {**body, "contact_id": contact["id"], "deal_id": deal["id"]}
    assert client.post("/api/activities", json=both).status_code == 422


def test_stage_type_cannot_be_logged_from_outside(client, make):
    contact = make.contact()
    body = {"type": "stage", "contact_id": contact["id"], "description": "x", "occurred_at": "2026-11-20T09:00:00"}
    assert client.post("/api/activities", json=body).status_code == 422


def test_edit_and_mark_done_and_not_done(client, make):
    note = make.activity(contact_id=make.contact()["id"], follow_up_date="2026-11-25")
    edited = client.patch(f"/api/activities/{note['id']}", json={"description": "New words", "type": "call"}).json()
    assert (edited["description"], edited["type"]) == ("New words", "call")
    assert client.patch(f"/api/activities/{note['id']}", json={"done": True}).json()["done"] is True
    assert client.patch(f"/api/activities/{note['id']}", json={"done": False}).json()["done"] is False
    cleared = client.patch(f"/api/activities/{note['id']}", json={"follow_up_date": None}).json()
    assert cleared["follow_up_date"] is None


@pytest.mark.parametrize("field", ["type", "description", "occurred_at", "done"])
def test_edit_refuses_null(client, make, field):
    note = make.activity(contact_id=make.contact()["id"])
    reply = client.patch(f"/api/activities/{note['id']}", json={field: None})
    assert reply.status_code == 422
    assert reply.json()["detail"].startswith(f"{field}:")


def test_stage_entries_cannot_be_edited_or_deleted(client, make):
    deal = make.deal(make.org()["id"])
    entry = client.get(f"/api/deals/{deal['id']}/timeline").json()[0]
    assert client.patch(f"/api/activities/{entry['id']}", json={"description": "x"}).status_code == 409
    assert client.delete(f"/api/activities/{entry['id']}").status_code == 409


def test_deal_timeline_has_activities_and_stage_entries_newest_first(client, make):
    deal = make.deal(make.org()["id"])
    make.activity(deal_id=deal["id"], description="Older", occurred_at="2026-11-01T09:00:00")
    make.activity(deal_id=deal["id"], description="Newer", occurred_at="2026-11-22T09:00:00")
    assert descriptions(client, f"/api/deals/{deal['id']}/timeline") == ["Added at New", "Newer", "Older"]


def test_contact_timeline_includes_deals_where_main_contact_naming_the_deal(client, make):
    contact = make.contact()
    deal = make.deal(make.org()["id"], contact_id=contact["id"])
    make.activity(contact_id=contact["id"], description="On the contact", occurred_at="2026-11-01T09:00:00")
    make.activity(deal_id=deal["id"], description="On the deal", occurred_at="2026-11-10T09:00:00")

    entries = client.get(f"/api/contacts/{contact['id']}/timeline").json()

    assert [e["description"] for e in entries] == ["Added at New", "On the deal", "On the contact"]
    assert entries[1]["deal"]["name"] == "Fleet tracking rollout"


def test_contact_timeline_follows_new_main_contact(client, make):
    old, new = make.contact(name="Old"), make.contact(name="New")
    deal = make.deal(make.org()["id"], contact_id=old["id"])
    make.activity(deal_id=deal["id"], description="Deal call")

    client.patch(f"/api/deals/{deal['id']}", json={"contact_id": new["id"]})

    assert "Deal call" not in descriptions(client, f"/api/contacts/{old['id']}/timeline")
    assert "Deal call" in descriptions(client, f"/api/contacts/{new['id']}/timeline")


def test_organization_timeline_has_contact_and_deal_activities_naming_each(client, make):
    org = make.org()
    other = make.org(name="Other")
    contact = make.contact(organization_id=org["id"])
    deal = make.deal(org["id"])
    make.activity(contact_id=contact["id"], description="Contact note", occurred_at="2026-11-01T09:00:00")
    make.activity(deal_id=deal["id"], description="Deal note", occurred_at="2026-11-02T09:00:00")
    make.activity(contact_id=make.contact(organization_id=other["id"])["id"], description="Elsewhere")

    entries = client.get(f"/api/organizations/{org['id']}/timeline").json()

    assert [e["description"] for e in entries] == ["Added at New", "Deal note", "Contact note"]
    assert entries[1]["deal"]["name"] == "Fleet tracking rollout"
    assert entries[2]["contact"]["name"] == "Dana Reyes"
