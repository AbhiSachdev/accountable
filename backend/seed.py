"""Fill the database with the sample data. `python -m backend.seed` empties it and starts again."""

import random
from datetime import date, datetime, time, timedelta

from sqlalchemy import Connection, delete, func, insert, select

from backend import clock
from backend.db import db_path, make_engine
from backend.deals.rules import LABELS, USUAL_PROBABILITY
from backend.samples import ACTIVITIES, CONTACTS, DEALS, ORGANIZATIONS
from backend.tables import activities, contacts, deals, metadata, organizations

DAYS_BETWEEN_STAGES = 18


def build(today: date) -> dict[str, list[dict]]:
    rng = random.Random(2026)

    def day(offset: int) -> date:
        return today + timedelta(days=offset)

    def moment(days_ago: int) -> datetime:
        return datetime.combine(day(-days_ago), time(rng.randint(9, 17), rng.choice((0, 10, 15, 20, 30, 40, 45, 50))))

    websites = {name: website for name, _, website, _ in ORGANIZATIONS}
    org_ids = {name: i for i, (name, *_) in enumerate(ORGANIZATIONS, start=1)}
    orgs = [
        {"id": org_ids[name], "name": name, "industry": industry, "website": website, "notes": notes}
        for name, industry, website, notes in ORGANIZATIONS
    ]

    contact_ids = {name: i for i, (name, *_) in enumerate(CONTACTS, start=1)}
    people = [
        {
            "id": contact_ids[name],
            "name": name,
            "email": f"{name.lower().replace(' ', '.').replace(chr(39), '')}@{websites[org] if org else 'example.com'}",
            "phone": f"(212) 555-{100 + contact_ids[name]:04d}",
            "job_title": title,
            "organization_id": org_ids.get(org),
            "status": status,
        }
        for name, org, title, status in CONTACTS
    ]

    deal_ids = {name: i for i, (name, *_) in enumerate(DEALS, start=1)}
    deal_rows, entries, positions = [], [], {}
    for name, org, contact, path, value, close, probability, moved in DEALS:
        stage = path[-1]
        positions[stage] = positions.get(stage, -1) + 1
        deal_rows.append(
            {
                "id": deal_ids[name],
                "name": name,
                "organization_id": org_ids[org],
                "contact_id": contact_ids[contact],
                "stage": stage,
                "value": value,
                "probability": probability or USUAL_PROBABILITY[stage],
                "close_date": day(close),
                "position": positions[stage],
            }
        )
        last_change = -close if moved is None else moved
        for step, at in enumerate(path):
            text = f"Added at {LABELS[at]}" if step == 0 else f"Moved from {LABELS[path[step - 1]]} to {LABELS[at]}"
            days_ago = last_change + DAYS_BETWEEN_STAGES * (len(path) - 1 - step)
            entries.append(
                {
                    "type": "stage",
                    "contact_id": None,
                    "deal_id": deal_ids[name],
                    "description": text,
                    "occurred_at": moment(days_ago),
                    "follow_up_date": None,
                    "done": False,
                }
            )

    for kind, on_kind, on, text, days_ago, follow_up, done in ACTIVITIES:
        entries.append(
            {
                "type": kind,
                "contact_id": contact_ids[on] if on_kind == "contact" else None,
                "deal_id": deal_ids[on] if on_kind == "deal" else None,
                "description": text,
                "occurred_at": moment(days_ago),
                "follow_up_date": None if follow_up is None else day(follow_up),
                "done": done,
            }
        )
    entries.sort(key=lambda entry: entry["occurred_at"])
    acts = [{"id": i, **entry} for i, entry in enumerate(entries, start=1)]
    return {"organizations": orgs, "contacts": people, "deals": deal_rows, "activities": acts}


def is_empty(conn: Connection) -> bool:
    return all(
        conn.execute(select(func.count()).select_from(table)).scalar_one() == 0 for table in metadata.sorted_tables
    )


def reset(conn: Connection, today: date) -> None:
    data = build(today)
    for table in (activities, deals, contacts, organizations):
        conn.execute(delete(table))
    for table in (organizations, contacts, deals, activities):
        conn.execute(insert(table), data[table.name])


def main() -> None:
    path = db_path()
    engine = make_engine(path)
    metadata.create_all(engine)
    with engine.begin() as conn:
        reset(conn, clock.today())
    engine.dispose()
    print(f"Loaded the sample data into {path}")


if __name__ == "__main__":
    main()
