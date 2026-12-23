"""End-to-end API tests for LearnPlay AI backend."""

from __future__ import annotations

import os
import sys
from pathlib import Path

# Use an isolated temporary SQLite DB for tests
TEST_DB = Path(__file__).resolve().parent / "test_learnplay.db"
os.environ["DATABASE_URL"] = f"sqlite:///{TEST_DB.as_posix()}"
os.environ["AI_PROVIDER"] = "demo"
os.environ["SECRET_KEY"] = "test-secret-key-for-learnplay-pytest"

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from fastapi.testclient import TestClient  # noqa: E402

from app.database import Base, engine, init_db  # noqa: E402
from app.main import app  # noqa: E402


def setup_module():
    Base.metadata.drop_all(bind=engine)
    init_db()


def teardown_module():
    engine.dispose()
    if TEST_DB.exists():
        TEST_DB.unlink()


def test_full_student_workflow():
    client = TestClient(app)

    # 1. Health & AI status
    health = client.get("/api/health")
    assert health.status_code == 200
    assert health.json()["ai"]["mode"] == "demo"

    # 2. Registration
    reg = client.post(
        "/api/auth/register",
        json={
            "full_name": "Ananya Krishnan",
            "email": "ananya@learnplay.edu",
            "password": "password123",
            "grade_level": "High School",
            "preferred_language": "both",
        },
    )
    assert reg.status_code == 201, reg.text
    token = reg.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    # Duplicate registration blocked
    dup = client.post(
        "/api/auth/register",
        json={
            "full_name": "Ananya Again",
            "email": "ananya@learnplay.edu",
            "password": "password123",
        },
    )
    assert dup.status_code == 409

    # 3. Login
    login = client.post(
        "/api/auth/login",
        json={"email": "ananya@learnplay.edu", "password": "password123"},
    )
    assert login.status_code == 200

    # Wrong password rejected
    bad_login = client.post(
        "/api/auth/login",
        json={"email": "ananya@learnplay.edu", "password": "wrong"},
    )
    assert bad_login.status_code == 401

    # 4. AI Assistant (English & Tamil demo mode clearly labelled)
    explain_en = client.post(
        "/api/assistant/explain",
        json={"question": "Explain photosynthesis simply", "language": "en"},
        headers=headers,
    )
    assert explain_en.status_code == 200
    data_en = explain_en.json()
    assert data_en["mode"] == "demo"
    assert data_en["demo_notice"] is not None
    assert len(data_en["examples"]) >= 2
    assert len(data_en["short_notes"]) >= 2

    explain_ta = client.post(
        "/api/assistant/explain",
        json={"question": "Explain gravity", "language": "ta"},
        headers=headers,
    )
    assert explain_ta.status_code == 200
    assert explain_ta.json()["language"] == "ta"

    hist = client.get("/api/assistant/history", headers=headers)
    assert hist.status_code == 200
    assert len(hist.json()) == 2

    # 5. Smart Quiz Generator + Submission
    quiz = client.post(
        "/api/quizzes/generate",
        json={"topic": "Mathematics", "difficulty": "medium", "num_questions": 4, "language": "en"},
        headers=headers,
    )
    assert quiz.status_code == 200
    q_data = quiz.json()
    assert len(q_data["questions"]) == 4
    assert all(len(q["options"]) == 4 for q in q_data["questions"])

    # Intentionally submit 1 correct, 3 wrong to verify weak-topic detection
    answers = [
        q_data["questions"][0]["correct_index"],
        (q_data["questions"][1]["correct_index"] + 1) % 4,
        (q_data["questions"][2]["correct_index"] + 1) % 4,
        (q_data["questions"][3]["correct_index"] + 1) % 4,
    ]
    sub = client.post(
        "/api/quizzes/submit",
        json={
            "topic": "Mathematics",
            "difficulty": "medium",
            "questions": q_data["questions"],
            "user_answers": answers,
            "mode": q_data["mode"],
            "provider": q_data["provider"],
        },
        headers=headers,
    )
    assert sub.status_code == 200
    assert sub.json()["correct_answers"] == 1
    assert sub.json()["score_percent"] == 25.0

    # 6. Games
    words = client.get("/api/games/word-challenges")
    assert words.status_code == 200
    assert len(words.json()["words"]) >= 5

    g_sub = client.post(
        "/api/games/submit-score",
        json={"game_type": "math_challenge", "score": 80, "max_score": 100, "details": {"correct": 8}},
        headers=headers,
    )
    assert g_sub.status_code == 200
    assert g_sub.json()["points_earned"] > 0

    # 7. Dashboard, Analytics & Recommendations
    dash = client.get("/api/progress/dashboard", headers=headers)
    assert dash.status_code == 200
    assert dash.json()["summary"]["total_quizzes"] == 1
    assert dash.json()["summary"]["games_played"] == 1
    assert dash.json()["summary"]["current_streak"] >= 1
    assert dash.json()["summary"]["total_points"] > 0

    analytics = client.get("/api/progress/analytics", headers=headers)
    assert analytics.status_code == 200
    assert len(analytics.json()["weak_topics"]) == 1
    assert analytics.json()["weak_topics"][0]["topic"] == "Mathematics"

    # 8. Profile update & password change
    prof = client.put(
        "/api/auth/profile",
        json={"full_name": "Ananya K.", "learning_goal": "Score 95% in Math and Science"},
        headers=headers,
    )
    assert prof.status_code == 200
    assert prof.json()["full_name"] == "Ananya K."

    pw = client.post(
        "/api/auth/change-password",
        json={"current_password": "password123", "new_password": "newPassword456"},
        headers=headers,
    )
    assert pw.status_code == 200
