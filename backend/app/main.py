"""FastAPI application entrypoint for LearnPlay AI."""

from __future__ import annotations

from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from .ai_service import get_ai_status
from .config import settings
from .database import init_db
from .routers import assistant, auth, games, progress, quizzes


@asynccontextmanager
async def lifespan(app: FastAPI):
    init_db()
    yield


app = FastAPI(
    title=settings.app_name,
    version=settings.version,
    description=(
        "Backend API for LearnPlay AI — Smart Interactive Learning Platform "
        "featuring JWT auth, SQLite persistence, bilingual English/Tamil AI tutoring "
        "with clearly labelled Demo Mode, smart quiz generation, educational games, "
        "and personalized progress analytics."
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


@app.get("/", tags=["Health"])
def root():
    return {
        "name": settings.app_name,
        "version": settings.version,
        "status": "running",
        "ai": get_ai_status(),
        "docs": "/docs",
    }


@app.get("/api/health", tags=["Health"])
def health():
    return {"status": "ok", "ai": get_ai_status()}
