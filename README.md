# LearnPlay AI — Smart Interactive Learning Platform

LearnPlay AI is a full-stack, responsive AI-powered educational web application built with **React**, **Tailwind CSS**, **Chart.js**, **FastAPI**, **Python NLP**, and **SQLite**. It helps students learn through bilingual AI explanations (English & Tamil), smart MCQ quizzes, interactive educational games, progress analytics, and personalized study recommendations.

---

## Features

1. **User Authentication & Student Profile**
   - Secure registration, login, and password change with **bcrypt** password hashing and **JWT** tokens.
   - Customizable student profile (grade level, preferred language, learning goal, avatar color).
2. **AI Learning Assistant (English & தமிழ்)**
   - Beginner-friendly explanations, real-world examples, short revision notes, and NLP-extracted keywords.
   - Supports **English**, **Tamil**, and **Both** modes.
   - Automatically saves history to SQLite and awards learning points.
   - Supports live **Google Gemini** or **OpenAI** API via environment variables.
   - When no API key is configured, runs a clearly labelled **Demo Mode** powered by local Python NLP utilities (never pretending offline output is live AI).
3. **Smart Quiz Generator**
   - Topic-based 4-option multiple-choice quizzes (Easy / Medium / Hard, 3–10 questions, English or Tamil).
   - Automatic score calculation, points earned, answer review, and explanations saved in SQLite.
4. **Educational Games Hub**
   - **Word Guessing Game** (hints + lives)
   - **Memory Matching Game** (educational concept pairs)
   - **Mathematics Challenge** (45-second timed sprint)
   - **Science Quiz Game** (interactive rapid-fire science MCQs)
   - All game scores award points and update the student's daily streak.
5. **Student Dashboard & Progress Tracking**
   - Total quizzes completed, learning points, daily/longest streak, and recent activities.
   - Interactive **Chart.js** charts (weekly points trend, topic-wise mastery bar chart, activity mix doughnut, quiz score trend).
6. **AI Study Recommendations**
   - Analyzes topic-wise quiz performance to flag weak topics (`<60%`), recommend next steps, and suggest personalized practice questions.
7. **Modern SaaS UI/UX**
   - Purple & blue gradient theme, rounded glass cards, smooth animations, responsive sidebar & mobile drawer, and persistent **Dark / Light mode**.

---

## Project Structure

```text
learnplay ai/
├── backend/
│   ├── app/
│   │   ├── main.py              # FastAPI app entrypoint & CORS
│   │   ├── config.py            # Environment settings & AI provider resolution
│   │   ├── database.py          # SQLite SQLAlchemy setup
│   │   ├── models.py            # User, LearningQuery, QuizAttempt, GameScore, ActivityLog
│   │   ├── schemas.py           # Pydantic v2 request/response models
│   │   ├── security.py          # bcrypt hashing, JWT auth, streak/points tracker
│   │   ├── nlp_utils.py         # Python NLP keyword, topic, readability & note helpers
│   │   ├── ai_service.py        # Gemini/OpenAI HTTP client + labelled Demo Mode
│   │   └── routers/
│   │       ├── auth.py
│   │       ├── assistant.py
│   │       ├── quizzes.py
│   │       ├── games.py
│   │       └── progress.py
│   ├── tests/
│   │   └── test_api.py          # Automated end-to-end API tests
│   ├── requirements.txt
│   ├── .env.example
│   └── run.py
├── frontend/
│   ├── index.html
│   ├── package.json
│   ├── vite.config.js           # Proxies /api to http://127.0.0.1:8000
│   ├── tailwind.config.js
│   ├── postcss.config.js
│   └── src/
│       ├── api/client.js
│       ├── context/ (AuthContext, ThemeContext)
│       ├── components/ (Layout, BrandLogo, DemoModeBadge, StatCard, ...)
│       └── pages/
│           ├── LandingPage.jsx
│           ├── LoginPage.jsx
│           ├── RegisterPage.jsx
│           ├── DashboardPage.jsx
│           ├── AssistantPage.jsx
│           ├── QuizPage.jsx
│           ├── GamesPage.jsx
│           ├── ProgressPage.jsx
│           └── ProfilePage.jsx
└── README.md
```

---

## Local Setup & Installation

### Prerequisites
- **Python 3.10+** (tested on Python 3.13)
- **Node.js 18+** and **npm**

### 1. Backend Setup (FastAPI + SQLite)

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
copy .env.example .env
```

*(Optional)* Edit `backend/.env` to add a real AI key:
- `GEMINI_API_KEY=your_gemini_key` (recommended) **or**
- `OPENAI_API_KEY=your_openai_key`
- Always set a strong random `SECRET_KEY` for production.

Start the backend server:
```powershell
python run.py
```
- API runs at: `http://127.0.0.1:8000`
- Interactive Swagger docs: `http://127.0.0.1:8000/docs`
- SQLite database is auto-created at `backend/data/learnplay.db`.

### 2. Frontend Setup (React + Vite + Tailwind CSS)

Open a **second terminal**:
```powershell
cd frontend
npm install
npm run dev
```
- App runs at: `http://localhost:5173`
- Vite automatically proxies `/api/*` requests to `http://127.0.0.1:8000`.

### 3. Running Backend Tests

```powershell
cd backend
pytest -v
```

### 4. Building Frontend for Production

```powershell
cd frontend
npm run build
```

---

## Honest AI Mode Policy

LearnPlay AI **never disguises hardcoded data as real AI output**.
- When `GEMINI_API_KEY` or `OPENAI_API_KEY` is configured in `backend/.env`, responses display a **Live AI** badge showing the active provider (`gemini` or `openai`).
- When no API key is present (or if an upstream API call fails), the app clearly displays a **Demo Mode** badge and notice explaining that responses come from the local Python NLP engine and curated offline study bank.

---

## Security Notes

- Never commit `backend/.env` or API keys to Git (already listed in `.gitignore`).
- Passwords are salted and hashed with **bcrypt** before storage.
- Protected endpoints require a valid signed **JWT Bearer** token.
