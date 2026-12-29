from datetime import date

from sqlalchemy import func, insert, select

from backend.db import make_engine
from backend.deals.rules import LABELS, OPEN_STAGES
from backend.seed import build, reset
from backend.tables import activities, metadata, organizations

TODAY = date(2026, 11, 23)


def sample():
    return build(TODAY)


def test_counts_are_about_right():
    data = sample()
    assert 13 <= len(data["organizations"]) <= 17
    assert 36 <= len(data["contacts"]) <= 44
    assert 27 <= len(data["deals"]) <= 33
    assert 100 <= len(data["activities"]) <= 140


def test_every_contact_status_and_every_stage_is_present():
    data = sample()
    statuses = [c["status"] for c in data["contacts"]]
    assert 13 <= statuses.count("lead") <= 17
    assert 8 <= statuses.count("qualified") <= 12
    assert 13 <= statuses.count("customer") <= 17
    assert {d["stage"] for d in data["deals"]} == set(LABELS)
    assert any(c["organization_id"] is None for c in data["contacts"])


def test_deal_values_are_5000_to_150000():
    assert all(5000 <= d["value"] <= 150000 for d in sample()["deals"])


def test_won_deals_spread_over_at_least_eight_of_the_last_twelve_months():
    won = [d for d in sample()["deals"] if d["stage"] == "won"]
    months = {(d["close_date"].year, d["close_date"].month) for d in won}
    assert 10 <= len(won) <= 14
    assert len(months) >= 8
    assert all(d["close_date"] < TODAY for d in won)
    assert all(d["close_date"] >= date(2025, 12, 1) for d in won)


def test_three_open_deals_are_late():
    late = [d for d in sample()["deals"] if d["stage"] in OPEN_STAGES and d["close_date"] < TODAY]
    assert len(late) == 3


def test_follow_ups_include_upcoming_overdue_and_done():
    items = [a for a in sample()["activities"] if a["follow_up_date"]]
    open_items = [a for a in items if not a["done"]]
    upcoming = [a for a in open_items if 0 <= (a["follow_up_date"] - TODAY).days <= 7]
    overdue = [a for a in open_items if a["follow_up_date"] < TODAY]
    assert 4 <= len(upcoming) <= 6
    assert 3 <= len(overdue) <= 5
    assert any(a["done"] for a in items)


def test_main_contacts_of_won_deals_are_customers():
    data = sample()
    status = {c["id"]: c["status"] for c in data["contacts"]}
    for deal in data["deals"]:
        if deal["stage"] == "won" and deal["contact_id"]:
            assert status[deal["contact_id"]] == "customer", deal["name"]


def test_stage_entries_end_at_each_deal_current_stage():
    data = sample()
    for deal in data["deals"]:
        entries = sorted(
            (a for a in data["activities"] if a["type"] == "stage" and a["deal_id"] == deal["id"]),
            key=lambda a: a["occurred_at"],
        )
        assert entries, deal["name"]
        assert entries[0]["description"].startswith("Added at ")
        assert entries[-1]["description"].endswith(LABELS[deal["stage"]]), deal["name"]


def test_nothing_happens_in_the_future():
    data = sample()
    assert all(a["occurred_at"].date() < TODAY for a in data["activities"])


def test_same_data_twice_on_the_same_day():
    assert build(TODAY) == build(TODAY)


def test_reset_empties_and_refills(tmp_path):
    engine = make_engine(tmp_path / "seed.db")
    metadata.create_all(engine)
    with engine.begin() as conn:
        conn.execute(insert(organizations).values(name="Made by hand"))
        reset(conn, TODAY)
    with engine.connect() as conn:
        names = list(conn.execute(select(organizations.c.name)).scalars())
        assert "Made by hand" not in names
        assert len(names) == len(sample()["organizations"])
        assert conn.execute(select(func.count()).select_from(activities)).scalar_one() == len(sample()["activities"])
    engine.dispose()


def test_seed_on_a_new_file_creates_tables(tmp_path, monkeypatch):
    from backend import seed

    db = tmp_path / "brand-new" / "accountable.db"
    monkeypatch.setenv("ACCOUNTABLE_DB", str(db))
    seed.main()
    engine = make_engine(db)
    with engine.connect() as conn:
        assert conn.execute(select(func.count()).select_from(organizations)).scalar_one() > 0
    engine.dispose()
