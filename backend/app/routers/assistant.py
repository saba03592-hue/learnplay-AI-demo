"""AI Learning Assistant routes (English & Tamil explanations + history)."""

from __future__ import annotations

import json

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from ..ai_service import explain_concept, get_ai_status
from ..database import get_db
from ..models import LearningQuery, User
from ..nlp_utils import estimate_readability
from ..schemas import AIStatusResponse, ExplainRequest, ExplainResponse, QueryHistoryItem
from ..security import get_current_user, record_learning_activity

router = APIRouter(prefix="/api/assistant", tags=["AI Assistant"])


@router.get("/status", response_model=AIStatusResponse)
def ai_status():
    return AIStatusResponse(**get_ai_status())


@router.post("/explain", response_model=ExplainResponse)
async def explain(
    payload: ExplainRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    question = payload.question.strip()
    if len(question) < 3:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Please enter a meaningful educational question (at least 3 characters).",
        )

    result = await explain_concept(question, language=payload.language)
    points_earned = 10

    record = LearningQuery(
        user_id=current_user.id,
        question=question,
        language=payload.language,
        topic=result["topic"],
        explanation=result["explanation"],
        examples_json=json.dumps(result["examples"], ensure_ascii=False),
        short_notes_json=json.dumps(result["short_notes"], ensure_ascii=False),
        keywords_json=json.dumps(result["keywords"], ensure_ascii=False),
        mode=result["mode"],
        provider=result["provider"],
    )
    db.add(record)
    record_learning_activity(
        db=db,
        user=current_user,
        activity_type="assistant",
        title=f"Explored {result['topic']}",
        subtitle=question[:120],
        points_earned=points_earned,
    )
    db.commit()
    db.refresh(record)

    return ExplainResponse(
        id=record.id,
        question=record.question,
        language=record.language,
        topic=record.topic,
        explanation=record.explanation,
        examples=result["examples"],
        short_notes=result["short_notes"],
        keywords=result["keywords"],
        readability_level=estimate_readability(record.explanation),
        points_earned=points_earned,
        mode=result["mode"],
        provider=result["provider"],
        demo_notice=result["demo_notice"],
        created_at=record.created_at,
    )


@router.get("/history", response_model=list[QueryHistoryItem])
def history(
    limit: int = 20,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    rows = (
        db.query(LearningQuery)
        .filter(LearningQuery.user_id == current_user.id)
        .order_by(LearningQuery.created_at.desc())
        .limit(min(max(limit, 1), 50))
        .all()
    )
    return [
        QueryHistoryItem(
            id=row.id,
            question=row.question,
            language=row.language,
            topic=row.topic,
            explanation=row.explanation,
            examples=json.loads(row.examples_json or "[]"),
            short_notes=json.loads(row.short_notes_json or "[]"),
            keywords=json.loads(row.keywords_json or "[]"),
            mode=row.mode,
            provider=row.provider,
            created_at=row.created_at,
        )
        for row in rows
    ]


@router.delete("/history/{query_id}")
def delete_history_item(
    query_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    item = (
        db.query(LearningQuery)
        .filter(LearningQuery.id == query_id, LearningQuery.user_id == current_user.id)
        .first()
    )
    if not item:
        raise HTTPException(status_code=404, detail="History item not found.")
    db.delete(item)
    db.commit()
    return {"message": "Deleted successfully."}
