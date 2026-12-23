"""FastAPI application entrypoint for LearnPlay AI."""

from __future__ import annotations

from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles

from .ai_service import get_ai_status
from .config import settings
from .database import check_db_connection, init_db
from .routers import assistant, auth, games, progress, quizzes


@asynccontextmanager
async def lifespan(app: FastAPI):
    settings.validate_security()
    init_db()
    yield


app = FastAPI(
    title=settings.app_name,
    version=settings.version,
    description=(
        "Backend API for LearnPlay AI — Smart Interactive Learning Platform "
        "featuring JWT auth, SQLite/PostgreSQL persistence, bilingual English/Tamil "
        "AI tutoring with clearly labelled Demo Mode, smart quiz generation, "
        "educational games, and personalized progress analytics."
    ),
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router)
app.include_router(assistant.router)
app.include_router(quizzes.router)
app.include_router(games.router)
app.include_router(progress.router)


@app.get("/api/health", tags=["Health"])
def health():
    db_status = "ok"
    db_engine = "unknown"
    try:
        db_engine = check_db_connection()
    except Exception:
        db_status = "error"
    return {
        "status": "ok" if db_status == "ok" else "degraded",
        "database": {"status": db_status, "engine": db_engine},
        "ai": get_ai_status(),
    }


# Serve built React Vite SPA when frontend/dist is present (single-URL production deployment)
STATIC_DIR: Path = settings.static_dir
INDEX_HTML: Path = STATIC_DIR / "index.html"
ASSETS_DIR: Path = STATIC_DIR / "assets"

if ASSETS_DIR.is_dir():
    app.mount("/assets", StaticFiles(directory=str(ASSETS_DIR)), name="assets")


if INDEX_HTML.is_file():

    @app.get("/{full_path:path}", include_in_schema=False)
    def serve_spa(full_path: str):
        # Never swallow unknown API or OpenAPI routes with the frontend shell
        if full_path == "api" or full_path.startswith("api/"):
            raise HTTPException(status_code=404, detail="API endpoint not found.")

        if full_path:
            candidate = (STATIC_DIR / full_path).resolve()
            try:
                candidate.relative_to(STATIC_DIR)
            except ValueError as exc:
                raise HTTPException(status_code=404, detail="Not found.") from exc
            if candidate.is_file():
                return FileResponse(str(candidate))

        return FileResponse(str(INDEX_HTML))

else:

    @app.get("/", tags=["Health"])
    def root():
        return {
            "name": settings.app_name,
            "version": settings.version,
            "status": "running",
            "ai": get_ai_status(),
            "docs": "/docs",
        }
