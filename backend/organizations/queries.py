from sqlalchemy import Connection, delete, func, insert, select, update

from backend.db import fetch_row
from backend.deals.rules import OPEN_STAGES
from backend.errors import NotAllowed
from backend.tables import contacts, deals, organizations


def _count(n: int, word: str) -> str:
    return f"{n} {word}" if n == 1 else f"{n} {word}s"


def list_organizations(conn: Connection) -> list[dict]:
    is_mine = deals.c.organization_id == organizations.c.id
    is_open = deals.c.stage.in_(OPEN_STAGES)
    query = select(
        organizations,
        select(func.count()).where(contacts.c.organization_id == organizations.c.id).scalar_subquery().label("contact_count"),
        select(func.count()).where(is_mine, is_open).scalar_subquery().label("open_deal_count"),
        select(func.coalesce(func.sum(deals.c.value), 0)).where(is_mine, is_open).scalar_subquery().label("open_value"),
    ).order_by(organizations.c.name)
    return [dict(row) for row in conn.execute(query).mappings()]


def get_organization(conn: Connection, org_id: int) -> dict:
    org = fetch_row(conn, organizations, org_id, "Organization")
    org["contacts"] = [
        dict(row)
        for row in conn.execute(
            select(contacts).where(contacts.c.organization_id == org_id).order_by(contacts.c.name)
        ).mappings()
    ]
    org["deals"] = [
        dict(row)
        for row in conn.execute(
            select(deals, contacts.c.name.label("contact_name"))
            .select_from(deals.outerjoin(contacts, contacts.c.id == deals.c.contact_id))
            .where(deals.c.organization_id == org_id)
            .order_by(deals.c.close_date.desc())
        ).mappings()
    ]
    org["counts"] = {"contacts": len(org["contacts"]), "deals": len(org["deals"])}
    return org


def create_organization(conn: Connection, fields: dict) -> dict:
    org_id = conn.execute(insert(organizations).values(**fields)).inserted_primary_key[0]
    return fetch_row(conn, organizations, org_id, "Organization")


def update_organization(conn: Connection, org_id: int, changes: dict) -> dict:
    fetch_row(conn, organizations, org_id, "Organization")
    if changes:
        conn.execute(update(organizations).where(organizations.c.id == org_id).values(**changes))
    return fetch_row(conn, organizations, org_id, "Organization")


def delete_organization(conn: Connection, org_id: int) -> None:
    org = fetch_row(conn, organizations, org_id, "Organization")
    deal_count = conn.execute(select(func.count()).where(deals.c.organization_id == org_id)).scalar_one()
    if deal_count:
        raise NotAllowed(
            f"{org['name']} has {_count(deal_count, 'deal')}, so it can't be deleted. Delete or move its deals first."
        )
    conn.execute(delete(organizations).where(organizations.c.id == org_id))
