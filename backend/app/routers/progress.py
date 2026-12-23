"""Dashboard stats, Chart.js analytics, and AI study recommendations."""

from __future__ import annotations

from collections import defaultdict
from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from ..ai_service import build_recommendations_from_analytics, get_ai_status
from ..database import get_db
from ..models import ActivityLog, GameScore, LearningQuery, QuizAttempt, User
from ..security import get_current_user

router = APIRouter(prefix="/api/progress", tags=["Progress & Analytics"])


def _compute_topic_performance(attempts: list[QuizAttempt]) -> list[dict]:
    grouped: dict[str, list[float]] = defaultdict(list)
    for attempt in attempts:
        grouped[attempt.topic].append(float(attempt.score_percent))

    result = []
    for topic, scores in grouped.items():
        avg = round(sum(scores) / len(scores), 1)
        best = round(max(scores), 1)
        status = "strong" if avg >= 80 else ("moderate" if avg >= 60 else "weak")
        result.append(
            {
                "topic": topic,
                "attempts": len(scores),
                "average_score": avg,
                "best_score": best,
                "status": status,
            }
        )
    result.sort(key=lambda x: x["average_score"])
    return result


@router.get("/dashboard")
def dashboard(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    quizzes = (
        db.query(QuizAttempt)
        .filter(QuizAttempt.user_id == current_user.id)
        .order_by(QuizAttempt.created_at.desc())
        .all()
    )
    games = db.query(GameScore).filter(GameScore.user_id == current_user.id).all()
    queries = db.query(LearningQuery).filter(LearningQuery.user_id == current_user.id).all()
    activities = (
        db.query(ActivityLog)
        .filter(ActivityLog.user_id == current_user.id)
        .order_by(ActivityLog.created_at.desc())
        .limit(8)
        .all()
    )

    topic_performance = _compute_topic_performance(quizzes)
    avg_quiz_score = (
        round(sum(q.score_percent for q in quizzes) / len(quizzes), 1) if quizzes else 0.0
    )

    # Last 7 days points trend for Chart.js
    today = datetime.now(timezone.utc).date()
    day_buckets: dict[str, int] = {
        (today - timedelta(days=i)).isoformat(): 0 for i in range(6, -1, -1)
    }
    all_logs = (
        db.query(ActivityLog)
        .filter(ActivityLog.user_id == current_user.id)
        .all()
    )
    for log in all_logs:
        day_key = log.created_at.date().isoformat()
        if day_key in day_buckets:
            day_buckets[day_key] += log.points_earned

    weekly_labels = [
        datetime.fromisoformat(day_key).strftime("%a") for day_key in day_buckets.keys()
    ]
    weekly_points = list(day_buckets.values())

    recommendations = build_recommendations_from_analytics(topic_performance)

    return {
        "summary": {
            "total_quizzes": len(quizzes),
            "total_points": current_user.total_points,
            "current_streak": current_user.current_streak,
            "longest_streak": current_user.longest_streak,
            "average_quiz_score": avg_quiz_score,
            "games_played": len(games),
            "ai_questions_asked": len(queries),
        },
        "weekly_progress": {
            "labels": weekly_labels,
            "points": weekly_points,
        },
        "topic_performance": topic_performance,
        "recent_activities": [
            {
                "id": act.id,
                "activity_type": act.activity_type,
                "title": act.title,
                "subtitle": act.subtitle,
                "points_earned": act.points_earned,
                "created_at": act.created_at,
            }
            for act in activities
        ],
        "recommendations": recommendations[:3],
        "ai_status": get_ai_status(),
    }


@router.get("/analytics")
def analytics(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    quizzes = (
        db.query(QuizAttempt)
        .filter(QuizAttempt.user_id == current_user.id)
        .order_by(QuizAttempt.created_at.asc())
        .all()
    )
    games = db.query(GameScore).filter(GameScore.user_id == current_user.id).all()
    queries = db.query(LearningQuery).filter(LearningQuery.user_id == current_user.id).all()

    topic_performance = _compute_topic_performance(quizzes)
    weak_topics = [t for t in topic_performance if t["status"] == "weak"]
    strong_topics = [t for t in topic_performance if t["status"] == "strong"]

    game_breakdown: dict[str, dict] = defaultdict(lambda: {"plays": 0, "total_points": 0, "best_score": 0})
    for g in games:
        entry = game_breakdown[g.game_type]
        entry["plays"] += 1
        entry["total_points"] += g.points_earned
        entry["best_score"] = max(entry["best_score"], g.score)

    return {
        "total_quizzes": len(quizzes),
        "total_games": len(games),
        "total_ai_questions": len(queries),
        "total_points": current_user.total_points,
        "average_score": round(sum(q.score_percent for q in quizzes) / len(quizzes), 1)
        if quizzes
        else 0.0,
        "quiz_trend": [
            {
                "label": f"{q.topic[:12]} #{idx + 1}",
                "topic": q.topic,
                "score": q.score_percent,
                "difficulty": q.difficulty,
                "date": q.created_at.strftime("%b %d"),
            }
            for idx, q in enumerate(quizzes[-12:])
        ],
        "topic_performance": topic_performance,
        "weak_topics": weak_topics,
        "strong_topics": strong_topics,
        "game_breakdown": [
            {"game_type": k, **v} for k, v in game_breakdown.items()
        ],
        "recommendations": build_recommendations_from_analytics(topic_performance),
    }


@router.get("/recommendations")
def recommendations(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    quizzes = db.query(QuizAttempt).filter(QuizAttempt.user_id == current_user.id).all()
    topic_performance = _compute_topic_performance(quizzes)
    return {
        "weak_topics": [t for t in topic_performance if t["status"] == "weak"],
        "recommendations": build_recommendations_from_analytics(topic_performance),
    }
