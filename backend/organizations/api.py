from fastapi import APIRouter
from pydantic import BaseModel

from backend.activities import queries as activity_queries
from backend.db import Conn
from backend.fields import UNSET, RequiredText
from backend.organizations import queries

router = APIRouter(prefix="/organizations", tags=["organizations"])


class OrganizationIn(BaseModel):
    name: RequiredText
    website: str = ""
    industry: str = ""
    notes: str = ""


class OrganizationPatch(BaseModel):
    name: RequiredText = UNSET
    website: str = UNSET
    industry: str = UNSET
    notes: str = UNSET


@router.get("")
def list_organizations(conn: Conn):
    return queries.list_organizations(conn)


@router.post("", status_code=201)
def add_organization(body: OrganizationIn, conn: Conn):
    return queries.create_organization(conn, body.model_dump())


@router.get("/{org_id}")
def get_organization(org_id: int, conn: Conn):
    return queries.get_organization(conn, org_id)


@router.patch("/{org_id}")
def edit_organization(org_id: int, body: OrganizationPatch, conn: Conn):
    return queries.update_organization(conn, org_id, body.model_dump(exclude_unset=True))


@router.delete("/{org_id}", status_code=204)
def delete_organization(org_id: int, conn: Conn):
    queries.delete_organization(conn, org_id)


@router.get("/{org_id}/timeline")
def organization_timeline(org_id: int, conn: Conn):
    return activity_queries.organization_timeline(conn, org_id)
