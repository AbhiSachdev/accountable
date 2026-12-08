from sqlalchemy import Connection, select

from backend.activities.queries import activity_items
from backend.tables import deals


def load_deals(conn: Connection) -> list[dict]:
    query = select(deals.c.stage, deals.c.value, deals.c.probability, deals.c.close_date)
    return [dict(row) for row in conn.execute(query).mappings()]


def load_activities(conn: Connection) -> list[dict]:
    return activity_items(conn)
