"""Smart Quiz Generator and submission/scoring routes."""

from __future__ import annotations

import json

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from ..ai_service import generate_quiz
from ..database import get_db
from ..models import QuizAttempt, User
from ..nlp_utils import normalize_topic_label
from ..schemas import (
    QuizGenerateRequest,
    QuizGenerateResponse,
    QuizHistoryItem,
    QuizResultItem,
    QuizSubmitRequest,
    QuizSubmitResponse,
)
from ..security import get_current_user, record_learning_activity

router = APIRouter(prefix="/api/quizzes", tags=["Quiz Generator"])


@router.post("/generate", response_model=QuizGenerateResponse)
async def create_quiz(
    payload: QuizGenerateRequest,
    current_user: User = Depends(get_current_user),
):
    topic = normalize_topic_label(payload.topic)
    data = await generate_quiz(
        topic=topic,
        difficulty=payload.difficulty,
        num_questions=payload.num_questions,
        language=payload.language,
    )
    return QuizGenerateResponse(**data)


@router.post("/submit", response_model=QuizSubmitResponse)
def submit_quiz(
    payload: QuizSubmitRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if not payload.questions:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Quiz must contain at least one question.",
        )
    if len(payload.user_answers) != len(payload.questions):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Answer count does not match the number of questions.",
        )

    correct_count = 0
    results: list[QuizResultItem] = []

    for question, selected in zip(payload.questions, payload.user_answers):
        is_correct = selected == question.correct_index
        if is_correct:
            correct_count += 1
        results.append(
            QuizResultItem(
                id=question.id,
                question=question.question,
                options=question.options,
                selected_index=selected,
                correct_index=question.correct_index,
                is_correct=is_correct,
                explanation=question.explanation,
            )
        )

    total = len(payload.questions)
    score_percent = round((correct_count / total) * 100.0, 1)
    multiplier = {"easy": 10, "medium": 15, "hard": 20}.get(payload.difficulty, 10)
    points_earned = correct_count * multiplier + (20 if score_percent == 100 else 0)
    topic = normalize_topic_label(payload.topic)

    attempt = QuizAttempt(
        user_id=current_user.id,
        topic=topic,
        difficulty=payload.difficulty,
        total_questions=total,
        correct_answers=correct_count,
        score_percent=score_percent,
        points_earned=points_earned,
        questions_json=json.dumps([q.model_dump() for q in payload.questions], ensure_ascii=False),
        user_answers_json=json.dumps(payload.user_answers),
        mode=payload.mode,
        provider=payload.provider,
    )
    db.add(attempt)
    record_learning_activity(
        db=db,
        user=current_user,
        activity_type="quiz",
        title=f"{topic} Quiz ({payload.difficulty.title()})",
        subtitle=f"Scored {correct_count}/{total} ({score_percent}%)",
        points_earned=points_earned,
    )
    db.commit()
    db.refresh(attempt)
    db.refresh(current_user)

    return QuizSubmitResponse(
        attempt_id=attempt.id,
        topic=topic,
        difficulty=payload.difficulty,
        total_questions=total,
        correct_answers=correct_count,
        score_percent=score_percent,
        points_earned=points_earned,
        new_total_points=current_user.total_points,
        current_streak=current_user.current_streak,
        results=results,
        created_at=attempt.created_at,
    )


@router.get("/history", response_model=list[QuizHistoryItem])
def quiz_history(
    limit: int = 20,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    rows = (
        db.query(QuizAttempt)
        .filter(QuizAttempt.user_id == current_user.id)
        .order_by(QuizAttempt.created_at.desc())
        .limit(min(max(limit, 1), 50))
        .all()
    )
    return [QuizHistoryItem.model_validate(row, from_attributes=True) for row in rows]
