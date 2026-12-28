from datetime import date, datetime
from typing import Literal

from fastapi import APIRouter
from pydantic import BaseModel, model_validator

from backend.activities import queries
from backend.db import Conn
from backend.fields import UNSET, RequiredText

router = APIRouter(prefix="/activities", tags=["activities"])

Kind = Literal["note", "call", "email"]


class ActivityIn(BaseModel):
    type: Kind
    contact_id: int | None = None
    deal_id: int | None = None
    description: RequiredText
    occurred_at: datetime
    follow_up_date: date | None = None
    done: bool = False

    @model_validator(mode="after")
    def on_one_record(self):
        if (self.contact_id is None) == (self.deal_id is None):
            raise ValueError("an activity is logged on one contact or one deal")
        return self


class ActivityPatch(BaseModel):
    type: Kind = UNSET
    description: RequiredText = UNSET
    occurred_at: datetime = UNSET
    follow_up_date: date | None = None
    done: bool = UNSET


@router.post("", status_code=201)
def log_activity(body: ActivityIn, conn: Conn):
    return queries.create_activity(conn, body.model_dump())


@router.patch("/{activity_id}")
def edit_activity(activity_id: int, body: ActivityPatch, conn: Conn):
    return queries.update_activity(conn, activity_id, body.model_dump(exclude_unset=True))


@router.delete("/{activity_id}", status_code=204)
def delete_activity(activity_id: int, conn: Conn):
    queries.delete_activity(conn, activity_id)
