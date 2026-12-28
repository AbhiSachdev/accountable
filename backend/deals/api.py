from datetime import date
from typing import Annotated, Literal

from fastapi import APIRouter
from pydantic import BaseModel, Field

from backend import clock
from backend.activities import queries as activity_queries
from backend.db import Conn
from backend.deals import queries
from backend.fields import UNSET, RequiredText

router = APIRouter(prefix="/deals", tags=["deals"])

Stage = Literal["new", "qualified", "proposal", "negotiation", "won", "lost"]
Value = Annotated[int, Field(ge=0)]
Probability = Annotated[int, Field(ge=0, le=100)]


class DealIn(BaseModel):
    name: RequiredText
    organization_id: int
    contact_id: int | None = None
    stage: Stage
    value: Value
    probability: Probability = UNSET
    close_date: date


class DealPatch(BaseModel):
    name: RequiredText = UNSET
    organization_id: int = UNSET
    contact_id: int | None = None
    stage: Stage = UNSET
    value: Value = UNSET
    probability: Probability = UNSET
    close_date: date = UNSET


class Move(BaseModel):
    stage: Stage
    index: Annotated[int, Field(ge=0)]


@router.get("")
def list_deals(conn: Conn):
    return queries.list_deals(conn)


@router.post("", status_code=201)
def add_deal(body: DealIn, conn: Conn):
    return queries.create_deal(conn, body.model_dump(exclude_unset=True), clock.today(), clock.now())


@router.get("/{deal_id}")
def get_deal(deal_id: int, conn: Conn):
    return queries.get_deal(conn, deal_id)


@router.patch("/{deal_id}")
def edit_deal(deal_id: int, body: DealPatch, conn: Conn):
    return queries.update_deal(conn, deal_id, body.model_dump(exclude_unset=True), clock.today(), clock.now())


@router.post("/{deal_id}/move")
def move_deal(deal_id: int, body: Move, conn: Conn):
    return queries.move_deal(conn, deal_id, body.stage, body.index, clock.today(), clock.now())


@router.delete("/{deal_id}", status_code=204)
def delete_deal(deal_id: int, conn: Conn):
    queries.delete_deal(conn, deal_id)


@router.get("/{deal_id}/timeline")
def deal_timeline(deal_id: int, conn: Conn):
    return activity_queries.deal_timeline(conn, deal_id)
