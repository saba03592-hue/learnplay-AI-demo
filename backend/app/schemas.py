"""Pydantic v2 request and response schemas for LearnPlay AI."""

from __future__ import annotations

from datetime import datetime
from typing import Any, Literal

from pydantic import BaseModel, Field, field_validator


# --- Auth & Profile ---

class UserRegisterRequest(BaseModel):
    full_name: str = Field(..., min_length=2, max_length=120)
    email: str = Field(..., min_length=5, max_length=255)
    password: str = Field(..., min_length=6, max_length=128)
    grade_level: str = Field(default="High School", max_length=60)
    preferred_language: Literal["en", "ta", "both"] = "en"

    @field_validator("email")
    @classmethod
    def validate_email(cls, value: str) -> str:
        email = value.strip().lower()
        if "@" not in email or "." not in email.split("@")[-1]:
            raise ValueError("Please enter a valid email address.")
        return email

    @field_validator("full_name")
    @classmethod
    def validate_name(cls, value: str) -> str:
        name = value.strip()
        if len(name) < 2:
            raise ValueError("Full name must be at least 2 characters.")
        return name


class UserLoginRequest(BaseModel):
    email: str = Field(..., min_length=5, max_length=255)
    password: str = Field(..., min_length=1, max_length=128)

    @field_validator("email")
    @classmethod
    def normalize_email(cls, value: str) -> str:
        return value.strip().lower()


class UserProfileUpdateRequest(BaseModel):
    full_name: str | None = Field(default=None, min_length=2, max_length=120)
    grade_level: str | None = Field(default=None, min_length=2, max_length=60)
    preferred_language: Literal["en", "ta", "both"] | None = None
    learning_goal: str | None = Field(default=None, max_length=255)
    avatar_color: str | None = Field(default=None, pattern=r"^#[0-9a-fA-F]{6}$")


class PasswordChangeRequest(BaseModel):
    current_password: str = Field(..., min_length=1, max_length=128)
    new_password: str = Field(..., min_length=6, max_length=128)


class UserResponse(BaseModel):
    id: int
    full_name: str
    email: str
    grade_level: str
    preferred_language: str
    learning_goal: str
    avatar_color: str
    total_points: int
    current_streak: int
    longest_streak: int
    created_at: datetime

    model_config = {"from_attributes": True}


class AuthTokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserResponse


# --- AI Learning Assistant ---

class AIStatusResponse(BaseModel):
    mode: Literal["live", "demo"]
    provider: str
    model: str | None = None
    message: str


class ExplainRequest(BaseModel):
    question: str = Field(..., min_length=3, max_length=1000)
    language: Literal["en", "ta", "both"] = "en"


class ExplainResponse(BaseModel):
    id: int
    question: str
    language: str
    topic: str
    explanation: str
    examples: list[str]
    short_notes: list[str]
    keywords: list[str]
    readability_level: str
    points_earned: int
    mode: Literal["live", "demo"]
    provider: str
    demo_notice: str | None = None
    created_at: datetime


class QueryHistoryItem(BaseModel):
    id: int
    question: str
    language: str
    topic: str
    explanation: str
    examples: list[str]
    short_notes: list[str]
    keywords: list[str]
    mode: str
    provider: str
    created_at: datetime


# --- Quiz Generator ---

class QuizQuestionSchema(BaseModel):
    id: int
    question: str
    options: list[str] = Field(..., min_length=4, max_length=4)
    correct_index: int = Field(..., ge=0, le=3)
    explanation: str


class QuizGenerateRequest(BaseModel):
    topic: str = Field(..., min_length=2, max_length=120)
    difficulty: Literal["easy", "medium", "hard"] = "medium"
    num_questions: int = Field(default=5, ge=3, le=10)
    language: Literal["en", "ta"] = "en"


class QuizGenerateResponse(BaseModel):
    topic: str
    difficulty: str
    language: str
    questions: list[QuizQuestionSchema]
    mode: Literal["live", "demo"]
    provider: str
    demo_notice: str | None = None


class QuizSubmitRequest(BaseModel):
    topic: str = Field(..., min_length=2, max_length=120)
    difficulty: Literal["easy", "medium", "hard"] = "medium"
    questions: list[QuizQuestionSchema]
    user_answers: list[int]
    mode: str = "demo"
    provider: str = "demo"


class QuizResultItem(BaseModel):
    id: int
    question: str
    options: list[str]
    selected_index: int
    correct_index: int
    is_correct: bool
    explanation: str


class QuizSubmitResponse(BaseModel):
    attempt_id: int
    topic: str
    difficulty: str
    total_questions: int
    correct_answers: int
    score_percent: float
    points_earned: int
    new_total_points: int
    current_streak: int
    results: list[QuizResultItem]
    created_at: datetime


class QuizHistoryItem(BaseModel):
    id: int
    topic: str
    difficulty: str
    total_questions: int
    correct_answers: int
    score_percent: float
    points_earned: int
    mode: str
    provider: str
    created_at: datetime


# --- Games ---

class GameScoreSubmitRequest(BaseModel):
    game_type: Literal["word_guess", "memory_match", "math_challenge", "science_quiz"]
    score: int = Field(..., ge=0, le=10000)
    max_score: int = Field(default=100, ge=1, le=10000)
    details: dict[str, Any] = Field(default_factory=dict)


class GameScoreResponse(BaseModel):
    id: int
    game_type: str
    score: int
    max_score: int
    points_earned: int
    new_total_points: int
    current_streak: int
    details: dict[str, Any]
    created_at: datetime


# --- Dashboard & Recommendations ---

class ActivityItem(BaseModel):
    id: int
    activity_type: str
    title: str
    subtitle: str
    points_earned: int
    created_at: datetime


class TopicPerformanceItem(BaseModel):
    topic: str
    attempts: int
    average_score: float
    best_score: float
    status: Literal["strong", "moderate", "weak"]


class RecommendationItem(BaseModel):
    topic: str
    priority: Literal["high", "medium", "low"]
    reason: str
    action: str
    practice_questions: list[str]
