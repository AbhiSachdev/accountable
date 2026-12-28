import os
from pathlib import Path
from typing import Annotated

from fastapi import Depends, Request
from sqlalchemy import Connection, Engine, Table, create_engine, event, insert, select

from backend.errors import NotFound


def db_path() -> Path:
    return Path(os.environ.get("ACCOUNTABLE_DB", "data/accountable.db"))


def make_engine(path) -> Engine:
    path = Path(path)
    path.parent.mkdir(parents=True, exist_ok=True)
    engine = create_engine(f"sqlite:///{path}", connect_args={"timeout": 15})

    @event.listens_for(engine, "connect")
    def turn_on_foreign_keys(dbapi_connection, _record):
        autocommit = dbapi_connection.autocommit
        dbapi_connection.autocommit = True
        cursor = dbapi_connection.cursor()
        cursor.execute("PRAGMA foreign_keys=ON")
        cursor.close()
        dbapi_connection.autocommit = autocommit

    return engine


def get_conn(request: Request):
    with request.app.state.engine.begin() as conn:
        yield conn


Conn = Annotated[Connection, Depends(get_conn, scope="function")]


def insert_row(conn: Connection, table: Table, fields: dict) -> int:
    return conn.execute(insert(table).values(**fields).returning(table.c.id)).scalar_one()


def fetch_row(conn: Connection, table: Table, row_id: int, what: str) -> dict:
    row = conn.execute(select(table).where(table.c.id == row_id)).mappings().first()
    if row is None:
        raise NotFound(what)
    return dict(row)
