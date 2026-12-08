def test_dashboard_route_returns_every_part(client, make):
    org = make.org()
    contact = make.contact()
    make.deal(org["id"], stage="proposal", value=20000)
    make.deal(org["id"], stage="won", value=5000, close_date="2026-11-02")
    make.activity(contact_id=contact["id"], follow_up_date="2026-11-24")

    reply = client.get("/api/dashboard")

    assert reply.status_code == 200
    figures = reply.json()
    assert set(figures) == {"open", "by_stage", "won", "win_rate", "months", "funnel", "follow_ups", "recent"}
    assert figures["open"] == {"count": 1, "value": 20000, "expected": 10000}
    assert figures["won"] == {"count": 1, "value": 5000}
    assert [a["description"] for a in figures["follow_ups"]["upcoming"]] == ["Spoke about pricing"]
    assert figures["follow_ups"]["upcoming"][0]["contact"]["name"] == "Dana Reyes"
    assert figures["recent"][0]["type"] == "stage"
