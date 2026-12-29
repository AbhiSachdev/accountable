from sqlalchemy import Connection, delete, func, select, update

from backend.db import fetch_row, insert_row
from backend.tables import activities, contacts, deals, organizations


def _check_organization(conn: Connection, fields: dict) -> None:
    if fields.get("organization_id") is not None:
        fetch_row(conn, organizations, fields["organization_id"], "Organization")


def list_contacts(conn: Connection) -> list[dict]:
    query = (
        select(contacts, organizations.c.name.label("organization_name"))
        .select_from(contacts.outerjoin(organizations, organizations.c.id == contacts.c.organization_id))
        .order_by(contacts.c.name)
    )
    return [dict(row) for row in conn.execute(query).mappings()]


def get_contact(conn: Connection, contact_id: int) -> dict:
    contact = fetch_row(conn, contacts, contact_id, "Contact")
    org_id = contact["organization_id"]
    contact["organization"] = (
        dict(
            conn.execute(select(organizations.c.id, organizations.c.name).where(organizations.c.id == org_id))
            .mappings()
            .one()
        )
        if org_id is not None
        else None
    )
    contact["deals"] = [
        dict(row)
        for row in conn.execute(
            select(deals, organizations.c.name.label("organization_name"))
            .select_from(deals.join(organizations, organizations.c.id == deals.c.organization_id))
            .where(deals.c.contact_id == contact_id)
            .order_by(deals.c.close_date.desc())
        ).mappings()
    ]
    activity_count = conn.execute(select(func.count()).where(activities.c.contact_id == contact_id)).scalar_one()
    contact["counts"] = {"activities": activity_count, "deals": len(contact["deals"])}
    return contact


def create_contact(conn: Connection, fields: dict) -> dict:
    _check_organization(conn, fields)
    contact_id = insert_row(conn, contacts, fields)
    return fetch_row(conn, contacts, contact_id, "Contact")


def update_contact(conn: Connection, contact_id: int, changes: dict) -> dict:
    fetch_row(conn, contacts, contact_id, "Contact")
    _check_organization(conn, changes)
    if changes:
        conn.execute(update(contacts).where(contacts.c.id == contact_id).values(**changes))
    return fetch_row(conn, contacts, contact_id, "Contact")


def delete_contact(conn: Connection, contact_id: int) -> None:
    fetch_row(conn, contacts, contact_id, "Contact")
    conn.execute(delete(contacts).where(contacts.c.id == contact_id))


def make_customer(conn: Connection, contact_id: int) -> None:
    conn.execute(
        update(contacts).where(contacts.c.id == contact_id, contacts.c.status != "customer").values(status="customer")
    )
