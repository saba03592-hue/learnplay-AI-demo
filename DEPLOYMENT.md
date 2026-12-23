# Deploying LearnPlay AI on Render (Free Public URL)

This guide walks you through deploying **LearnPlay AI** (React Vite frontend + FastAPI backend) under a **single public HTTPS URL** on Render using Docker and a **persistent PostgreSQL database**.

---

## Architecture Overview

- **Single Public URL:** FastAPI serves both the REST API (`/api/*`) and the compiled React Vite SPA (`frontend/dist`) from the same origin.
- **No `localhost` in Production:** The frontend uses relative `/api/...` URLs when `VITE_API_URL` is empty during the Docker build.
- **Render Port Binding:** The container runs `uvicorn` bound to `0.0.0.0` using Render's injected `PORT` environment variable.
- **SPA Refresh Support:** Direct visits and browser refreshes on `/dashboard`, `/assistant`, `/quizzes`, `/games`, `/progress`, `/profile`, `/login`, and `/register` serve `index.html`, while unknown `/api/*` paths return JSON `404`.
- **Persistent External Database:** SQLAlchemy automatically detects and normalizes `postgres://` and `postgresql://` URLs with connection pooling (`pool_pre_ping=True`, `pool_recycle=300`) so user accounts, quiz history, game scores, and streaks persist across deploys and restarts.

---

## Prerequisites

1. A free [GitHub](https://github.com) account.
2. A free [Render](https://render.com) account.
3. *(Optional)* A free [Google Gemini API key](https://aistudio.google.com/) or OpenAI API key for live AI responses. Without a key, LearnPlay AI runs in its clearly labelled **Demo Mode**.

---

## Step 1: Push Your Project to GitHub

From the project root folder (`learnplay ai/`):

```powershell
git init
git add .
git status
```

Verify that **no `.env` files, passwords, API keys, or `.db` files** appear in `git status` (`.gitignore` already excludes them). Then commit and push:

```powershell
git commit -m "Prepare LearnPlay AI for Render deployment"
git branch -M main
git remote add origin https://github.com/<your-username>/<your-repo-name>.git
git push -u origin main
```

---

## Step 2: Choose Your Persistent Database Option

### Option A — Quickest (Render Blueprint with Free Render PostgreSQL)

> **Important:** Render's free PostgreSQL tier **expires after 30 days**. Use Option B if you want free storage with no 30-day expiration.

1. Log in to the [Render Dashboard](https://dashboard.render.com).
2. Click **New +** → **Blueprint**.
3. Connect your GitHub repository containing `render.yaml`.
4. Render detects both:
   - Web service: `learnplay-ai` (`runtime: docker`, `plan: free`)
   - Database: `learnplay-db` (`plan: free`)
5. Click **Apply**. Render automatically:
   - Generates a strong random `SECRET_KEY`.
   - Injects `DATABASE_URL` from `learnplay-db`.
   - Builds `Dockerfile` and starts your app on `0.0.0.0:$PORT`.
6. *(Optional)* Go to **learnplay-ai → Environment** and add `GEMINI_API_KEY` (or `OPENAI_API_KEY`), then save to trigger a redeploy.

---

### Option B — Permanently Free External PostgreSQL (Recommended: Neon or Supabase)

Use this option if you want user registrations, logins, and progress to persist beyond Render's 30-day free Postgres limit.

1. Create a free PostgreSQL database on [Neon](https://neon.tech) or [Supabase](https://supabase.com).
2. Copy the **PostgreSQL connection string** from your database provider dashboard (make sure it includes `?sslmode=require` if required by your provider):
   ```text
   postgresql://USERNAME:PASSWORD@HOST/DATABASE?sslmode=require
   ```
   *(Never commit this URL to Git!)*
3. In the [Render Dashboard](https://dashboard.render.com), click **New +** → **Web Service**.
4. Select your GitHub repository and configure:
   - **Name:** `learnplay-ai`
   - **Runtime:** `Docker`
   - **Instance Type:** `Free`
   - **Health Check Path:** `/api/health`
5. Under **Environment Variables**, add:

| Key | Value | Notes |
| --- | --- | --- |
| `ENVIRONMENT` | `production` | Enables strict `SECRET_KEY` check |
| `SECRET_KEY` | *(generate a strong random string)* | Generate locally with `python -c "import secrets; print(secrets.token_urlsafe(48))"` |
| `DATABASE_URL` | *(your Neon/Supabase connection string)* | Keep private — never commit to Git |
| `ACCESS_TOKEN_EXPIRE_MINUTES` | `10080` | 7-day JWT session lifetime |
| `AI_PROVIDER` | `auto` | Uses Gemini/OpenAI if key present, else Demo Mode |
| `GEMINI_API_KEY` | *(optional)* | Enables live Google Gemini AI |
| `GEMINI_MODEL` | `gemini-2.5-flash` | Default Gemini model |
| `OPENAI_API_KEY` | *(optional)* | Alternative OpenAI provider |
| `OPENAI_MODEL` | `gpt-4o-mini` | Default OpenAI model |

6. Click **Create Web Service**.

---

## Step 3: Verify Your Live Deployment

Once Render shows **Live**, open your assigned public URL (`https://<your-service>.onrender.com`) and verify:

1. **Health Check:** Visit `https://<your-service>.onrender.com/api/health`
   - Expect JSON with `"status": "ok"` and `"database": {"status": "ok", "engine": "postgresql"}`.
2. **Registration & Persistence:** Register a new student account, take a quiz or play a game, then **refresh the page** and check the Dashboard.
3. **SPA Refresh Support:** Refresh directly on `https://<your-service>.onrender.com/dashboard`, `/assistant`, `/quizzes`, `/games`, `/progress`, and `/profile` — every route should load cleanly without a 404.
4. **Unknown API Route:** Visit `https://<your-service>.onrender.com/api/does-not-exist` — should return JSON `{"detail":"API endpoint not found."}` with HTTP `404`.
5. **AI Mode Indicator:**
   - If you configured `GEMINI_API_KEY` or `OPENAI_API_KEY`, the AI Assistant shows a **Live AI** badge.
   - If no key is configured, it clearly displays **Demo Mode**.

---

## Security Checklist

- Never commit `.env`, API keys, JWT secrets, or database passwords to GitHub.
- `ENVIRONMENT=production` causes the backend to **fail fast on startup** if `SECRET_KEY` is missing, shorter than 24 characters, or set to the dev fallback.
- The Docker container runs as a non-root user (`appuser`).
- `.dockerignore` prevents `.env`, local SQLite databases, and `backend/tests/` from entering the container image.
- Passwords are salted and hashed with **bcrypt** before database storage.

---

## Troubleshooting

- **First request feels slow:** Render Free web services sleep after ~15 minutes of inactivity. The first request after sleep takes ~30–60 seconds to wake up.
- **`Insecure SECRET_KEY configuration` on startup:** Ensure `SECRET_KEY` is set in Render Environment Variables with at least 24 random characters (or generated by `render.yaml`).
- **Database connection error:** Verify `DATABASE_URL` in Render Environment Variables is valid, accessible from the internet, and includes `?sslmode=require` if using Neon/Supabase.
- **Database tables missing:** Tables are automatically created at app startup via SQLAlchemy's `init_db()` in FastAPI's lifespan hook.
- **Frontend shows Demo Mode even after adding an API key:** Confirm `GEMINI_API_KEY` (or `OPENAI_API_KEY`) is spelled correctly and redeploy the service.

---

## Optional: Local Docker Smoke Test

If you have Docker installed locally, you can test the exact production image:

```powershell
docker build -t learnplay-ai .
docker run --rm -p 10000:10000 `
  -e ENVIRONMENT=production `
  -e SECRET_KEY="replace-with-a-random-local-test-secret-32chars" `
  -e PORT=10000 `
  learnplay-ai
```

Then open `http://localhost:10000` (and `http://localhost:10000/api/health`).
