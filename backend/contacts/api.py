from typing import Annotated, Literal

from fastapi import APIRouter
from pydantic import BaseModel, StringConstraints

from backend.activities import queries as activity_queries
from backend.contacts import queries
from backend.db import Conn
from backend.fields import UNSET, RequiredText

router = APIRouter(prefix="/contacts", tags=["contacts"])

Email = Annotated[str, StringConstraints(strip_whitespace=True, pattern=r"^$|^[^@\s]+@[^@\s]+\.[^@\s]+$")]
Status = Literal["lead", "qualified", "customer"]


class ContactIn(BaseModel):
    name: RequiredText
    email: Email = ""
    phone: str = ""
    job_title: str = ""
    organization_id: int | None = None
    status: Status = "lead"


class ContactPatch(BaseModel):
    name: RequiredText = UNSET
    email: Email = UNSET
    phone: str = UNSET
    job_title: str = UNSET
    organization_id: int | None = None
    status: Status = UNSET


@router.get("")
def list_contacts(conn: Conn):
    return queries.list_contacts(conn)


@router.post("", status_code=201)
def add_contact(body: ContactIn, conn: Conn):
    return queries.create_contact(conn, body.model_dump())


@router.get("/{contact_id}")
def get_contact(contact_id: int, conn: Conn):
    return queries.get_contact(conn, contact_id)


@router.patch("/{contact_id}")
def edit_contact(contact_id: int, body: ContactPatch, conn: Conn):
    return queries.update_contact(conn, contact_id, body.model_dump(exclude_unset=True))


@router.delete("/{contact_id}", status_code=204)
def delete_contact(contact_id: int, conn: Conn):
    queries.delete_contact(conn, contact_id)


@router.get("/{contact_id}/timeline")
def contact_timeline(contact_id: int, conn: Conn):
    return activity_queries.contact_timeline(conn, contact_id)
