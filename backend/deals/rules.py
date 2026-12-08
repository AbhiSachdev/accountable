from datetime import date

STAGES = ("new", "qualified", "proposal", "negotiation", "won", "lost")
OPEN_STAGES = ("new", "qualified", "proposal", "negotiation")
CLOSED_STAGES = ("won", "lost")
LABELS = {stage: stage.capitalize() for stage in STAGES}
USUAL_PROBABILITY = {"new": 10, "qualified": 25, "proposal": 50, "negotiation": 75, "won": 100, "lost": 0}


def stage_change(deal: dict | None, changes: dict, today: date) -> tuple[dict, str | None]:
    """Work out what saving `changes` does to `deal` (None for a new deal).

    Returns the fields to save and the timeline entry, or None when the stage stays the same.
    """
    old = deal["stage"] if deal else None
    new = changes.get("stage", old)
    updates = dict(changes)
    if new == old:
        return updates, None
    updates.setdefault("probability", USUAL_PROBABILITY[new])
    if new in CLOSED_STAGES:
        updates.setdefault("close_date", today)
    entry = f"Added at {LABELS[new]}" if old is None else f"Moved from {LABELS[old]} to {LABELS[new]}"
    return updates, entry


def new_order(ids: list[int], deal_id: int, index: int) -> list[int]:
    """The column's card order once `deal_id` sits at `index`, counting from 0."""
    order = [i for i in ids if i != deal_id]
    order.insert(max(0, min(index, len(order))), deal_id)
    return order
