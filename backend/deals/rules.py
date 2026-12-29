from datetime import date

STAGES = ("new", "qualified", "proposal", "negotiation", "won", "lost")
OPEN_STAGES = ("new", "qualified", "proposal", "negotiation")
CLOSED_STAGES = ("won", "lost")
LABELS = {stage: stage.capitalize() for stage in STAGES}
USUAL_PROBABILITY = {"new": 10, "qualified": 25, "proposal": 50, "negotiation": 75, "won": 100, "lost": 0}


def _with_stage_defaults(fields: dict, stage: str, today: date) -> dict:
    """Fill in what reaching `stage` sets, unless `fields` already says."""
    defaults: dict = {"probability": USUAL_PROBABILITY[stage]}
    if stage in CLOSED_STAGES:
        defaults["close_date"] = today
    return {**defaults, **fields}


def new_deal(fields: dict, today: date) -> tuple[dict, str]:
    """Returns the fields to save and the timeline entry for a new deal."""
    stage = fields["stage"]
    return _with_stage_defaults(fields, stage, today), f"Added at {LABELS[stage]}"


def stage_change(deal: dict, changes: dict, today: date) -> tuple[dict, str | None]:
    """Work out what saving `changes` does to `deal`.

    Returns the fields to save and the timeline entry, or None when the stage stays the same.
    """
    old = deal["stage"]
    new = changes.get("stage", old)
    if new == old:
        return changes, None
    return _with_stage_defaults(changes, new, today), f"Moved from {LABELS[old]} to {LABELS[new]}"


def new_order(ids: list[int], deal_id: int, index: int) -> list[int]:
    """The column's card order once `deal_id` sits at `index`, counting from 0."""
    order = [i for i in ids if i != deal_id]
    order.insert(max(0, min(index, len(order))), deal_id)
    return order
