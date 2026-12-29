from datetime import date, datetime

from backend.dashboard.rules import build_dashboard

TODAY = date(2026, 11, 23)


def deal(stage, value, probability=None, close_date=date(2027, 1, 15)):
    usual = {"new": 10, "qualified": 25, "proposal": 50, "negotiation": 75, "won": 100, "lost": 0}
    return {
        "stage": stage,
        "value": value,
        "probability": usual[stage] if probability is None else probability,
        "close_date": close_date,
    }


def activity(n, follow_up_date=None, done=False, occurred_at=None, type="note"):
    return {
        "id": n,
        "type": type,
        "description": f"Activity {n}",
        "occurred_at": occurred_at or datetime(2026, 11, 1, 9, 0),
        "follow_up_date": follow_up_date,
        "done": done,
        "contact": {"id": 1, "name": "Dana"},
        "deal": None,
    }


def board(deals=(), activities=()):
    return build_dashboard(list(deals), list(activities), TODAY)


def test_open_pipeline_and_expected_revenue_rounded():
    figures = board(
        [
            deal("new", 10000),
            deal("proposal", 33333),
            deal("won", 50000, close_date=TODAY),
            deal("lost", 7000, close_date=TODAY),
        ]
    )
    assert figures["open"] == {"count": 2, "value": 43333, "expected": 17667}


def test_by_stage_totals_for_open_stages():
    figures = board([deal("new", 10000), deal("new", 5000), deal("negotiation", 20000, probability=80)])
    assert figures["by_stage"] == [
        {"stage": "new", "count": 2, "value": 15000, "expected": 1500},
        {"stage": "qualified", "count": 0, "value": 0, "expected": 0},
        {"stage": "proposal", "count": 0, "value": 0, "expected": 0},
        {"stage": "negotiation", "count": 1, "value": 20000, "expected": 16000},
    ]


def test_months_are_this_month_and_the_eleven_before():
    months = [m["month"] for m in board()["months"]]
    assert months[0] == "2025-12"
    assert months[-1] == "2026-11"
    assert len(months) == 12


def test_won_deal_counts_in_month_of_close_date():
    figures = board([deal("won", 40000, close_date=date(2026, 9, 3)), deal("won", 15500, close_date=date(2026, 9, 29))])
    september = next(m for m in figures["months"] if m["month"] == "2026-09")
    assert (september["revenue"], september["count"]) == (55500, 2)
    assert figures["won"] == {"count": 2, "value": 55500}


def test_won_deal_older_than_twelve_months_is_left_out():
    figures = board([deal("won", 1000, close_date=date(2025, 11, 30)), deal("won", 2000, close_date=date(2025, 12, 1))])
    assert figures["won"] == {"count": 1, "value": 2000}
    assert sum(m["count"] for m in figures["months"]) == 1


def test_win_rate_over_last_twelve_months():
    closed = [deal("won", 1, close_date=date(2026, 5, 1)) for _ in range(3)]
    closed += [deal("lost", 1, close_date=date(2026, 6, 1)), deal("lost", 1, close_date=date(2025, 1, 1))]
    assert board(closed)["win_rate"] == {"won": 3, "lost": 1, "rate": 75}


def test_win_rate_is_null_when_none_closed():
    assert board([deal("new", 1)])["win_rate"] == {"won": 0, "lost": 0, "rate": None}


def test_funnel_counts_stage_or_later_and_leaves_out_lost():
    figures = board(
        [
            deal("new", 1000),
            deal("proposal", 2000),
            deal("won", 4000, close_date=date(2026, 10, 1)),
            deal("won", 8000, close_date=date(2025, 1, 1)),
            deal("lost", 16000, close_date=date(2026, 10, 1)),
        ]
    )
    assert figures["funnel"] == [
        {"stage": "new", "count": 3, "value": 7000},
        {"stage": "qualified", "count": 2, "value": 6000},
        {"stage": "proposal", "count": 2, "value": 6000},
        {"stage": "negotiation", "count": 1, "value": 4000},
        {"stage": "won", "count": 1, "value": 4000},
    ]


def test_overdue_oldest_first_and_excludes_done():
    figures = board(
        activities=[
            activity(1, follow_up_date=date(2026, 11, 20)),
            activity(2, follow_up_date=date(2026, 11, 16)),
            activity(3, follow_up_date=date(2026, 11, 18), done=True),
            activity(4),
        ]
    )
    assert [a["id"] for a in figures["follow_ups"]["overdue"]] == [2, 1]


def test_upcoming_includes_today_and_day_seven_not_day_eight():
    figures = board(
        activities=[
            activity(1, follow_up_date=date(2026, 11, 30)),
            activity(2, follow_up_date=date(2026, 12, 1)),
            activity(3, follow_up_date=TODAY),
            activity(4, follow_up_date=date(2026, 11, 22)),
            activity(5, follow_up_date=date(2026, 11, 25), done=True),
        ]
    )
    assert [a["id"] for a in figures["follow_ups"]["upcoming"]] == [3, 1]


def test_recent_is_ten_newest_including_stage_entries():
    items = [
        activity(n, occurred_at=datetime(2026, 11, n, 9, 0), type="stage" if n % 2 else "call") for n in range(1, 15)
    ]
    recent = board(activities=items)["recent"]
    assert [a["id"] for a in recent] == list(range(14, 4, -1))
    assert {a["type"] for a in recent} == {"stage", "call"}
