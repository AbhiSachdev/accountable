import pytest


def test_new_contact_starts_as_lead(make):
    assert make.contact()["status"] == "lead"


def test_email_must_look_like_an_email(client, make):
    reply = client.post("/api/contacts", json={"name": "Dana", "email": "dana-at-example"})
    assert reply.status_code == 422
    assert reply.json()["detail"].startswith("email:")
    assert make.contact(email="dana@example.com")["email"] == "dana@example.com"
    assert make.contact(email="")["email"] == ""


def test_list_includes_organization_name(client, make):
    org = make.org(name="Acme")
    make.contact(name="Ann", organization_id=org["id"])
    make.contact(name="Bob")

    rows = client.get("/api/contacts").json()

    assert [(r["name"], r["organization_name"]) for r in rows] == [("Ann", "Acme"), ("Bob", None)]


def test_get_includes_deals_and_delete_counts(client, make):
    org = make.org(name="Acme")
    contact = make.contact(organization_id=org["id"])
    deal = make.deal(org["id"], contact_id=contact["id"])
    make.activity(contact_id=contact["id"])
    make.activity(contact_id=contact["id"])
    make.activity(deal_id=deal["id"])

    reply = client.get(f"/api/contacts/{contact['id']}").json()

    assert reply["organization"] == {"id": org["id"], "name": "Acme"}
    assert [d["id"] for d in reply["deals"]] == [deal["id"]]
    assert reply["deals"][0]["organization_name"] == "Acme"
    assert reply["counts"] == {"activities": 2, "deals": 1}


def test_delete_removes_its_activities_and_clears_it_from_deals(client, make):
    org = make.org()
    contact = make.contact()
    deal = make.deal(org["id"], contact_id=contact["id"])
    note = make.activity(contact_id=contact["id"])

    assert client.delete(f"/api/contacts/{contact['id']}").status_code == 204

    assert client.get(f"/api/contacts/{contact['id']}").status_code == 404
    assert client.patch(f"/api/activities/{note['id']}", json={"done": True}).status_code == 404
    assert client.get(f"/api/deals/{deal['id']}").json()["contact"] is None


def test_edit_can_clear_the_organization(client, make):
    org = make.org()
    contact = make.contact(organization_id=org["id"])
    reply = client.patch(f"/api/contacts/{contact['id']}", json={"organization_id": None, "status": "qualified"})
    assert reply.json()["organization_id"] is None
    assert reply.json()["status"] == "qualified"


@pytest.mark.parametrize("field", ["name", "email", "phone", "job_title", "status"])
def test_edit_refuses_null(client, make, field):
    contact = make.contact()
    reply = client.patch(f"/api/contacts/{contact['id']}", json={field: None})
    assert reply.status_code == 422
    assert reply.json()["detail"].startswith(f"{field}:")
