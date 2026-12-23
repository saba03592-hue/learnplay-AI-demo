"""Educational games endpoints (word bank, science quiz bank, and score tracking)."""

from __future__ import annotations

import json
import random

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from ..ai_service import DEMO_QUIZ_BANKS, WORD_GUESS_BANK
from ..database import get_db
from ..models import GameScore, User
from ..schemas import GameScoreResponse, GameScoreSubmitRequest
from ..security import get_current_user, record_learning_activity

router = APIRouter(prefix="/api/games", tags=["Educational Games"])

GAME_LABELS = {
    "word_guess": "Word Guessing Game",
    "memory_match": "Memory Matching Game",
    "math_challenge": "Mathematics Challenge",
    "science_quiz": "Science Quiz Game",
}


@router.get("/word-challenges")
def get_word_challenges():
    words = list(WORD_GUESS_BANK)
    random.shuffle(words)
    return {"words": words}


@router.get("/science-questions")
def get_science_questions():
    questions = list(DEMO_QUIZ_BANKS["science"])
    random.shuffle(questions)
    return {
        "questions": [
            {
                "id": idx + 1,
                "question": q["question"],
                "options": q["options"],
                "correct_index": q["correct_index"],
                "explanation": q["explanation"],
            }
            for idx, q in enumerate(questions)
        ]
    }


@router.post("/submit-score", response_model=GameScoreResponse)
def submit_game_score(
    payload: GameScoreSubmitRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    ratio = min(payload.score / max(payload.max_score, 1), 1.0)
    points_earned = max(5, int(round(ratio * 50))) if payload.score > 0 else 0

    record = GameScore(
        user_id=current_user.id,
        game_type=payload.game_type,
        score=payload.score,
        max_score=payload.max_score,
        points_earned=points_earned,
        details_json=json.dumps(payload.details, ensure_ascii=False),
    )
    db.add(record)
    label = GAME_LABELS.get(payload.game_type, payload.game_type)
    record_learning_activity(
        db=db,
        user=current_user,
        activity_type="game",
        title=f"Played {label}",
        subtitle=f"Score: {payload.score}/{payload.max_score}",
        points_earned=points_earned,
    )
    db.commit()
    db.refresh(record)
    db.refresh(current_user)

    return GameScoreResponse(
        id=record.id,
        game_type=record.game_type,
        score=record.score,
        max_score=record.max_score,
        points_earned=record.points_earned,
        new_total_points=current_user.total_points,
        current_streak=current_user.current_streak,
        details=payload.details,
        created_at=record.created_at,
    )


@router.get("/history")
def game_history(
    limit: int = 20,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    rows = (
        db.query(GameScore)
        .filter(GameScore.user_id == current_user.id)
        .order_by(GameScore.created_at.desc())
        .limit(min(max(limit, 1), 50))
        .all()
    )
    return [
        {
            "id": row.id,
            "game_type": row.game_type,
            "game_label": GAME_LABELS.get(row.game_type, row.game_type),
            "score": row.score,
            "max_score": row.max_score,
            "points_earned": row.points_earned,
            "details": json.loads(row.details_json or "{}"),
            "created_at": row.created_at,
        }
        for row in rows
    ]
