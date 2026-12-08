from datetime import date

from backend.deals.rules import new_order, stage_change

TODAY = date(2026, 11, 23)


def deal(stage="proposal", probability=50, close_date=date(2027, 1, 15)):
    return {"stage": stage, "probability": probability, "close_date": close_date}


def test_stage_change_sets_usual_probability():
    updates, _ = stage_change(deal(), {"stage": "negotiation"}, TODAY)
    assert updates["probability"] == 75


def test_stage_change_keeps_probability_sent_in_same_save():
    updates, _ = stage_change(deal(), {"stage": "negotiation", "probability": 60}, TODAY)
    assert updates["probability"] == 60


def test_won_or_lost_sets_close_date_to_today():
    for stage in ("won", "lost"):
        updates, _ = stage_change(deal(), {"stage": stage}, TODAY)
        assert updates["close_date"] == TODAY


def test_close_date_sent_with_won_is_kept():
    updates, _ = stage_change(deal(), {"stage": "won", "close_date": date(2026, 11, 2)}, TODAY)
    assert updates["close_date"] == date(2026, 11, 2)


def test_back_to_open_stage_keeps_close_date():
    updates, _ = stage_change(deal("won", 100, date(2026, 10, 1)), {"stage": "negotiation"}, TODAY)
    assert "close_date" not in updates
    assert updates["probability"] == 75


def test_same_stage_changes_nothing_and_adds_no_entry():
    updates, entry = stage_change(deal(), {"stage": "proposal", "name": "Renamed"}, TODAY)
    assert updates == {"stage": "proposal", "name": "Renamed"}
    assert entry is None
    updates, entry = stage_change(deal(), {"probability": 35}, TODAY)
    assert updates == {"probability": 35}
    assert entry is None


def test_entry_reads_moved_from_or_added_at():
    _, entry = stage_change(deal(), {"stage": "negotiation"}, TODAY)
    assert entry == "Moved from Proposal to Negotiation"
    _, entry = stage_change(None, {"stage": "qualified", "close_date": TODAY}, TODAY)
    assert entry == "Added at Qualified"


def test_new_deal_gets_usual_probability_unless_sent():
    updates, _ = stage_change(None, {"stage": "qualified", "close_date": TODAY}, TODAY)
    assert updates["probability"] == 25
    updates, _ = stage_change(None, {"stage": "qualified", "close_date": TODAY, "probability": 40}, TODAY)
    assert updates["probability"] == 40


def test_new_order_within_a_column():
    assert new_order([1, 2, 3, 4], 1, 2) == [2, 3, 1, 4]
    assert new_order([1, 2, 3, 4], 4, 0) == [4, 1, 2, 3]


def test_new_order_into_another_column():
    assert new_order([5, 6, 7], 9, 1) == [5, 9, 6, 7]


def test_new_order_index_past_end_goes_to_bottom():
    assert new_order([5, 6], 9, 10) == [5, 6, 9]
    assert new_order([1, 2, 3], 1, 99) == [2, 3, 1]
