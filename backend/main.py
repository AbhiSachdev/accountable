from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse

from backend import clock
from backend.activities.api import router as activities_router
from backend.contacts.api import router as contacts_router
from backend.dashboard.api import router as dashboard_router
from backend.db import db_path, make_engine
from backend.deals.api import router as deals_router
from backend.errors import NotAllowed, NotFound
from backend.organizations.api import router as organizations_router
from backend.seed import is_empty, reset
from backend.tables import metadata


def _plain(error: dict) -> str:
    field = ".".join(str(part) for part in error["loc"] if part != "body")
    message = "this field is required" if error["type"] == "missing" else error["msg"][0].lower() + error["msg"][1:]
    return f"{field}: {message}" if field else message


def create_app(path=None) -> FastAPI:
    engine = make_engine(path or db_path())

    @asynccontextmanager
    async def lifespan(app: FastAPI):
        metadata.create_all(engine)
        with engine.begin() as conn:
            if is_empty(conn):
                reset(conn, clock.today())
        yield
        engine.dispose()

    app = FastAPI(title="Accountable", lifespan=lifespan)
    app.state.engine = engine

    for router in (organizations_router, contacts_router, deals_router, activities_router, dashboard_router):
        app.include_router(router, prefix="/api")

    @app.exception_handler(NotFound)
    async def not_found(_request: Request, error: NotFound):
        return JSONResponse(status_code=404, content={"detail": str(error)})

    @app.exception_handler(NotAllowed)
    async def not_allowed(_request: Request, error: NotAllowed):
        return JSONResponse(status_code=409, content={"detail": str(error)})

    @app.exception_handler(RequestValidationError)
    async def invalid(_request: Request, error: RequestValidationError):
        return JSONResponse(status_code=422, content={"detail": _plain(error.errors()[0])})

    return app


app = create_app()
