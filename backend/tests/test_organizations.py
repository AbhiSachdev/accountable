import pytest


def test_add_and_list_with_contact_count_open_deal_count_and_open_value(client, make):
    org = make.org(name="Acme", website="acme.com", industry="Retail", notes="Big account")
    make.contact(organization_id=org["id"])
    make.contact(name="Sam Lee", organization_id=org["id"])
    make.deal(org["id"], value=10000)
    make.deal(org["id"], value=5000, stage="proposal")
    make.deal(org["id"], value=99000, stage="won", close_date="2026-11-01")

    rows = client.get("/api/organizations").json()

    assert len(rows) == 1
    row = rows[0]
    assert row["name"] == "Acme"
    assert row["website"] == "acme.com"
    assert row["industry"] == "Retail"
    assert row["contact_count"] == 2
    assert row["open_deal_count"] == 2
    assert row["open_value"] == 15000


def test_name_is_required(client):
    reply = client.post("/api/organizations", json={"name": "  "})
    assert reply.status_code == 422
    assert isinstance(reply.json()["detail"], str)
    assert "name" in reply.json()["detail"]


def test_get_includes_contacts_deals_and_delete_counts(client, make):
    org = make.org()
    contact = make.contact(organization_id=org["id"])
    deal = make.deal(org["id"], contact_id=contact["id"])

    reply = client.get(f"/api/organizations/{org['id']}").json()

    assert reply["name"] == "Northwind Logistics"
    assert [c["id"] for c in reply["contacts"]] == [contact["id"]]
    assert [d["id"] for d in reply["deals"]] == [deal["id"]]
    assert reply["deals"][0]["contact_name"] == "Dana Reyes"
    assert reply["counts"] == {"contacts": 1, "deals": 1}


def test_edit(client, make):
    org = make.org()
    reply = client.patch(f"/api/organizations/{org['id']}", json={"industry": "Logistics"})
    assert reply.status_code == 200
    assert reply.json()["industry"] == "Logistics"
    assert reply.json()["name"] == "Northwind Logistics"


@pytest.mark.parametrize("field", ["name", "website", "industry", "notes"])
def test_edit_refuses_null(client, make, field):
    org = make.org()
    reply = client.patch(f"/api/organizations/{org['id']}", json={field: None})
    assert reply.status_code == 422
    assert reply.json()["detail"].startswith(f"{field}:")


def test_delete_without_deals_keeps_contacts_with_no_organization(client, make):
    org = make.org()
    contact = make.contact(organization_id=org["id"])

    assert client.delete(f"/api/organizations/{org['id']}").status_code == 204

    assert client.get(f"/api/organizations/{org['id']}").status_code == 404
    kept = client.get(f"/api/contacts/{contact['id']}").json()
    assert kept["organization_id"] is None


def test_delete_with_deals_is_refused_with_409_and_changes_nothing(client, make):
    org = make.org()
    for _ in range(3):
        make.deal(org["id"])

    reply = client.delete(f"/api/organizations/{org['id']}")

    assert reply.status_code == 409
    assert reply.json()["detail"] == (
        "Northwind Logistics has 3 deals, so it can't be deleted. Delete or move its deals first."
    )
    assert client.get(f"/api/organizations/{org['id']}").status_code == 200


def test_unknown_id_is_404(client):
    assert client.get("/api/organizations/999").status_code == 404
    assert client.patch("/api/organizations/999", json={"name": "X"}).status_code == 404
    assert client.delete("/api/organizations/999").status_code == 404
