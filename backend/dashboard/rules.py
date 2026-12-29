from datetime import date, timedelta

from backend.deals.rules import OPEN_STAGES, STAGES

FUNNEL_STAGES = ("new", "qualified", "proposal", "negotiation", "won")


def _expected(deals: list[dict]) -> int:
    """Value times probability, summed, rounded to the dollar."""
    return (sum(d["value"] * d["probability"] for d in deals) + 50) // 100


def _last_twelve_months(today: date) -> list[str]:
    year, month = today.year, today.month
    keys = []
    for _ in range(12):
        keys.append(f"{year}-{month:02d}")
        year, month = (year, month - 1) if month > 1 else (year - 1, 12)
    return keys[::-1]


def _month(d: date) -> str:
    return f"{d.year}-{d.month:02d}"


def build_dashboard(deals: list[dict], activities: list[dict], today: date) -> dict:
    months = _last_twelve_months(today)

    def in_window(deal: dict) -> bool:
        return _month(deal["close_date"]) in months

    open_deals = [d for d in deals if d["stage"] in OPEN_STAGES]
    won = [d for d in deals if d["stage"] == "won" and in_window(d)]
    lost = [d for d in deals if d["stage"] == "lost" and in_window(d)]
    reached = open_deals + won

    def stage_figures(stage: str) -> dict:
        at_stage = [d for d in open_deals if d["stage"] == stage]
        return {
            "stage": stage,
            "count": len(at_stage),
            "value": sum(d["value"] for d in at_stage),
            "expected": _expected(at_stage),
        }

    def month_figures(month: str) -> dict:
        in_month = [d for d in won if _month(d["close_date"]) == month]
        return {"month": month, "revenue": sum(d["value"] for d in in_month), "count": len(in_month)}

    def funnel_step(stage: str) -> dict:
        later = [d for d in reached if STAGES.index(d["stage"]) >= STAGES.index(stage)]
        return {"stage": stage, "count": len(later), "value": sum(d["value"] for d in later)}

    to_do = [a for a in activities if a["follow_up_date"] and not a["done"]]
    week_end = today + timedelta(days=7)

    return {
        "open": {
            "count": len(open_deals),
            "value": sum(d["value"] for d in open_deals),
            "expected": _expected(open_deals),
        },
        "by_stage": [stage_figures(stage) for stage in OPEN_STAGES],
        "won": {"count": len(won), "value": sum(d["value"] for d in won)},
        "win_rate": {
            "won": len(won),
            "lost": len(lost),
            "rate": round(100 * len(won) / (len(won) + len(lost))) if won or lost else None,
        },
        "months": [month_figures(month) for month in months],
        "funnel": [funnel_step(stage) for stage in FUNNEL_STAGES],
        "follow_ups": {
            "overdue": sorted((a for a in to_do if a["follow_up_date"] < today), key=lambda a: a["follow_up_date"]),
            "upcoming": sorted(
                (a for a in to_do if today <= a["follow_up_date"] <= week_end), key=lambda a: a["follow_up_date"]
            ),
        },
        "recent": sorted(activities, key=lambda a: (a["occurred_at"], a["id"]), reverse=True)[:10],
    }
