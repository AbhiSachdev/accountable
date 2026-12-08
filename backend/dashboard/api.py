from fastapi import APIRouter

from backend import clock
from backend.dashboard import queries
from backend.dashboard.rules import build_dashboard
from backend.db import Conn

router = APIRouter(prefix="/dashboard", tags=["dashboard"])


@router.get("")
def dashboard(conn: Conn):
    return build_dashboard(queries.load_deals(conn), queries.load_activities(conn), clock.today())
