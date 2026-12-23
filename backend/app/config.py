"""Configuration loader reading secure environment variables."""

from __future__ import annotations

import os
from dataclasses import dataclass, field
from pathlib import Path

from dotenv import load_dotenv

BACKEND_DIR = Path(__file__).resolve().parent.parent
PROJECT_ROOT = BACKEND_DIR.parent
DATA_DIR = BACKEND_DIR / "data"
DATA_DIR.mkdir(parents=True, exist_ok=True)

# Load .env from backend directory if present (never hardcode real secrets)
load_dotenv(BACKEND_DIR / ".env")

DEV_SECRET_FALLBACK = "learnplay-dev-secret-change-in-production-9f8e7d6c"


def _normalize_database_url(raw_url: str) -> str:
    """Normalize PostgreSQL URLs for SQLAlchemy 2.x (e.g. Render/Heroku postgres://)."""
    url = raw_url.strip()
    if url.startswith("postgres://"):
        return "postgresql://" + url[len("postgres://") :]
    return url


def _default_database_url() -> str:
    raw = os.getenv("DATABASE_URL", "").strip()
    if raw:
        return _normalize_database_url(raw)
    return f"sqlite:///{(DATA_DIR / 'learnplay.db').as_posix()}"


def _parse_origins(raw: str) -> list[str]:
    origins = [item.strip().rstrip("/") for item in raw.split(",") if item.strip()]
    render_url = os.getenv("RENDER_EXTERNAL_URL", "").strip().rstrip("/")
    if render_url and render_url not in origins:
        origins.append(render_url)
    return origins or ["http://localhost:5173", "http://127.0.0.1:5173"]


def _resolve_static_dir() -> Path:
    configured = os.getenv("STATIC_DIR", "").strip()
    if configured:
        return Path(configured).resolve()
    return (PROJECT_ROOT / "frontend" / "dist").resolve()


@dataclass
class Settings:
    app_name: str = "LearnPlay AI API"
    version: str = "1.0.0"
    environment: str = field(
        default_factory=lambda: os.getenv("ENVIRONMENT", "development").strip().lower()
    )
    secret_key: str = field(
        default_factory=lambda: os.getenv("SECRET_KEY", "").strip() or DEV_SECRET_FALLBACK
    )
    algorithm: str = "HS256"
    access_token_expire_minutes: int = field(
        default_factory=lambda: int(os.getenv("ACCESS_TOKEN_EXPIRE_MINUTES", "10080"))
    )
    database_url: str = field(default_factory=_default_database_url)
    static_dir: Path = field(default_factory=_resolve_static_dir)
    cors_origins: list[str] = field(
        default_factory=lambda: _parse_origins(
            os.getenv(
                "CORS_ORIGINS",
                "http://localhost:5173,http://127.0.0.1:5173,http://localhost:4173,http://127.0.0.1:4173",
            )
        )
    )
    ai_provider: str = field(
        default_factory=lambda: os.getenv("AI_PROVIDER", "auto").strip().lower()
    )
    gemini_api_key: str = field(
        default_factory=lambda: os.getenv("GEMINI_API_KEY", "").strip()
    )
    gemini_model: str = field(
        default_factory=lambda: os.getenv("GEMINI_MODEL", "gemini-2.5-flash").strip()
    )
    openai_api_key: str = field(
        default_factory=lambda: os.getenv("OPENAI_API_KEY", "").strip()
    )
    openai_model: str = field(
        default_factory=lambda: os.getenv("OPENAI_MODEL", "gpt-4o-mini").strip()
    )

    @property
    def is_production(self) -> bool:
        return self.environment == "production" or os.getenv("RENDER", "").lower() == "true"

    def validate_security(self) -> None:
        """Fail fast in production if insecure default JWT secret is still used."""
        if self.is_production and (
            not self.secret_key or self.secret_key == DEV_SECRET_FALLBACK or len(self.secret_key) < 24
        ):
            raise RuntimeError(
                "Insecure SECRET_KEY configuration for production. "
                "Set a strong random SECRET_KEY (at least 24 characters) in environment variables."
            )

    def resolve_ai_provider(self) -> tuple[str, str]:
        """Return (mode, provider) where mode is 'live' or 'demo'."""
        pref = self.ai_provider
        if pref == "demo":
            return ("demo", "demo")
        if pref == "gemini":
            if self.gemini_api_key:
                return ("live", "gemini")
            return ("demo", "demo")
        if pref == "openai":
            if self.openai_api_key:
                return ("live", "openai")
            return ("demo", "demo")
        # auto mode
        if self.gemini_api_key:
            return ("live", "gemini")
        if self.openai_api_key:
            return ("live", "openai")
        return ("demo", "demo")


settings = Settings()
