from datetime import datetime

from sqlalchemy import Connection, delete, insert, or_, select, update

from backend.db import fetch_row
from backend.errors import NotAllowed
from backend.tables import activities, contacts, deals, organizations

_on_contact = contacts.alias("on_contact")
_on_deal = deals.alias("on_deal")
_items = select(
    activities.c.id,
    activities.c.type,
    activities.c.description,
    activities.c.occurred_at,
    activities.c.follow_up_date,
    activities.c.done,
    activities.c.contact_id,
    _on_contact.c.name.label("contact_name"),
    activities.c.deal_id,
    _on_deal.c.name.label("deal_name"),
).select_from(
    activities.outerjoin(_on_contact, _on_contact.c.id == activities.c.contact_id).outerjoin(
        _on_deal, _on_deal.c.id == activities.c.deal_id
    )
)


def _shape(row) -> dict:
    return {
        "id": row["id"],
        "type": row["type"],
        "description": row["description"],
        "occurred_at": row["occurred_at"],
        "follow_up_date": row["follow_up_date"],
        "done": row["done"],
        "contact": {"id": row["contact_id"], "name": row["contact_name"]} if row["contact_id"] else None,
        "deal": {"id": row["deal_id"], "name": row["deal_name"]} if row["deal_id"] else None,
    }


def activity_items(conn: Connection, *where) -> list[dict]:
    """Activities with the names of what they're on, newest first."""
    query = _items.where(*where).order_by(activities.c.occurred_at.desc(), activities.c.id.desc())
    return [_shape(row) for row in conn.execute(query).mappings()]


def _item(conn: Connection, activity_id: int) -> dict:
    return activity_items(conn, activities.c.id == activity_id)[0]


def _changeable(conn: Connection, activity_id: int) -> dict:
    activity = fetch_row(conn, activities, activity_id, "Activity")
    if activity["type"] == "stage":
        raise NotAllowed("Stage entries can't be changed or deleted.")
    return activity


def create_activity(conn: Connection, fields: dict) -> dict:
    if fields.get("contact_id") is not None:
        fetch_row(conn, contacts, fields["contact_id"], "Contact")
    else:
        fetch_row(conn, deals, fields["deal_id"], "Deal")
    activity_id = conn.execute(insert(activities).values(**fields)).inserted_primary_key[0]
    return _item(conn, activity_id)


def update_activity(conn: Connection, activity_id: int, changes: dict) -> dict:
    _changeable(conn, activity_id)
    if changes:
        conn.execute(update(activities).where(activities.c.id == activity_id).values(**changes))
    return _item(conn, activity_id)


def delete_activity(conn: Connection, activity_id: int) -> None:
    _changeable(conn, activity_id)
    conn.execute(delete(activities).where(activities.c.id == activity_id))


def add_stage_entry(conn: Connection, deal_id: int, description: str, at: datetime) -> None:
    conn.execute(insert(activities).values(type="stage", deal_id=deal_id, description=description, occurred_at=at))


def deal_timeline(conn: Connection, deal_id: int) -> list[dict]:
    fetch_row(conn, deals, deal_id, "Deal")
    return activity_items(conn, activities.c.deal_id == deal_id)


def contact_timeline(conn: Connection, contact_id: int) -> list[dict]:
    fetch_row(conn, contacts, contact_id, "Contact")
    their_deals = select(deals.c.id).where(deals.c.contact_id == contact_id)
    return activity_items(conn, or_(activities.c.contact_id == contact_id, activities.c.deal_id.in_(their_deals)))


def organization_timeline(conn: Connection, org_id: int) -> list[dict]:
    fetch_row(conn, organizations, org_id, "Organization")
    its_contacts = select(contacts.c.id).where(contacts.c.organization_id == org_id)
    its_deals = select(deals.c.id).where(deals.c.organization_id == org_id)
    return activity_items(conn, or_(activities.c.contact_id.in_(its_contacts), activities.c.deal_id.in_(its_deals)))
