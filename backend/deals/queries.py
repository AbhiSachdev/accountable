from datetime import date, datetime

from sqlalchemy import Connection, delete, func, select, update

from backend.activities.queries import add_stage_entry
from backend.contacts.queries import make_customer
from backend.db import fetch_row, insert_row
from backend.deals.rules import new_deal, new_order, stage_change
from backend.tables import activities, contacts, deals, organizations


def _check_links(conn: Connection, fields: dict) -> None:
    if "organization_id" in fields:
        fetch_row(conn, organizations, fields["organization_id"], "Organization")
    if fields.get("contact_id") is not None:
        fetch_row(conn, contacts, fields["contact_id"], "Contact")


def _column(conn: Connection, stage: str) -> list[int]:
    return list(
        conn.execute(select(deals.c.id).where(deals.c.stage == stage).order_by(deals.c.position, deals.c.id)).scalars()
    )


def _write_positions(conn: Connection, ids: list[int]) -> None:
    for position, deal_id in enumerate(ids):
        conn.execute(update(deals).where(deals.c.id == deal_id).values(position=position))


def _place(conn: Connection, deal_id: int, old_stage: str | None, new_stage: str, index: int) -> None:
    """Put the deal at `index` in its column, and close the gap it left in its old column."""
    _write_positions(conn, new_order(_column(conn, new_stage), deal_id, index))
    if old_stage and old_stage != new_stage:
        _write_positions(conn, _column(conn, old_stage))


def _customer_rule(conn: Connection, deal_id: int) -> None:
    deal = fetch_row(conn, deals, deal_id, "Deal")
    if deal["stage"] == "won" and deal["contact_id"] is not None:
        make_customer(conn, deal["contact_id"])


def list_deals(conn: Connection) -> list[dict]:
    query = (
        select(deals, organizations.c.name.label("organization_name"), contacts.c.name.label("contact_name"))
        .select_from(
            deals.join(organizations, organizations.c.id == deals.c.organization_id).outerjoin(
                contacts, contacts.c.id == deals.c.contact_id
            )
        )
        .order_by(deals.c.position, deals.c.id)
    )
    return [dict(row) for row in conn.execute(query).mappings()]


def get_deal(conn: Connection, deal_id: int) -> dict:
    deal = fetch_row(conn, deals, deal_id, "Deal")
    org = (
        conn.execute(
            select(organizations.c.id, organizations.c.name).where(organizations.c.id == deal["organization_id"])
        )
        .mappings()
        .one()
    )
    deal["organization"] = dict(org)
    deal["contact"] = (
        dict(
            conn.execute(select(contacts.c.id, contacts.c.name).where(contacts.c.id == deal["contact_id"]))
            .mappings()
            .one()
        )
        if deal["contact_id"] is not None
        else None
    )
    deal["activity_count"] = conn.execute(select(func.count()).where(activities.c.deal_id == deal_id)).scalar_one()
    return deal


def create_deal(conn: Connection, fields: dict, today: date, now: datetime) -> dict:
    _check_links(conn, fields)
    values, entry = new_deal(fields, today)
    deal_id = insert_row(conn, deals, {**values, "position": -1})
    _place(conn, deal_id, None, values["stage"], 0)
    add_stage_entry(conn, deal_id, entry, now)
    _customer_rule(conn, deal_id)
    return get_deal(conn, deal_id)


def update_deal(conn: Connection, deal_id: int, changes: dict, today: date, now: datetime) -> dict:
    deal = fetch_row(conn, deals, deal_id, "Deal")
    _check_links(conn, changes)
    values, entry = stage_change(deal, changes, today)
    if values:
        conn.execute(update(deals).where(deals.c.id == deal_id).values(**values))
    if entry:
        _place(conn, deal_id, deal["stage"], values["stage"], 0)
        add_stage_entry(conn, deal_id, entry, now)
    _customer_rule(conn, deal_id)
    return get_deal(conn, deal_id)


def move_deal(conn: Connection, deal_id: int, stage: str, index: int, today: date, now: datetime) -> dict:
    deal = fetch_row(conn, deals, deal_id, "Deal")
    values, entry = stage_change(deal, {"stage": stage}, today)
    conn.execute(update(deals).where(deals.c.id == deal_id).values(**values))
    _place(conn, deal_id, deal["stage"], stage, index)
    if entry:
        add_stage_entry(conn, deal_id, entry, now)
    _customer_rule(conn, deal_id)
    return get_deal(conn, deal_id)


def delete_deal(conn: Connection, deal_id: int) -> None:
    fetch_row(conn, deals, deal_id, "Deal")
    conn.execute(delete(deals).where(deals.c.id == deal_id))
