"""Configuration loader reading secure environment variables."""

from __future__ import annotations

import os
from dataclasses import dataclass, field
from pathlib import Path

from dotenv import load_dotenv

BACKEND_DIR = Path(__file__).resolve().parent.parent
DATA_DIR = BACKEND_DIR / "data"
DATA_DIR.mkdir(parents=True, exist_ok=True)

# Load .env from backend directory if present (never hardcode real secrets)
load_dotenv(BACKEND_DIR / ".env")


def _parse_origins(raw: str) -> list[str]:
    origins = [item.strip() for item in raw.split(",") if item.strip()]
    return origins or ["http://localhost:5173", "http://127.0.0.1:5173"]


@dataclass
class Settings:
    app_name: str = "LearnPlay AI API"
    version: str = "1.0.0"
    secret_key: str = field(
        default_factory=lambda: os.getenv(
            "SECRET_KEY", "learnplay-dev-secret-change-in-production-9f8e7d6c"
        )
    )
    algorithm: str = "HS256"
    access_token_expire_minutes: int = field(
        default_factory=lambda: int(os.getenv("ACCESS_TOKEN_EXPIRE_MINUTES", "10080"))
    )
    database_url: str = field(
        default_factory=lambda: os.getenv(
            "DATABASE_URL", f"sqlite:///{(DATA_DIR / 'learnplay.db').as_posix()}"
        )
    )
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
