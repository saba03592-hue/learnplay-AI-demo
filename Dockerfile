# syntax=docker/dockerfile:1

# ============================================================
# Stage 1: Build React + Vite frontend (single-URL relative API)
# ============================================================
FROM node:20-alpine AS frontend-builder

WORKDIR /app/frontend

COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci

COPY frontend/ ./

# Keep VITE_API_URL empty so production requests use same-origin /api/* paths
ENV VITE_API_URL=""
RUN npm run build


# ============================================================
# Stage 2: FastAPI backend serving both /api/* and React SPA
# ============================================================
FROM python:3.12-slim AS runtime

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PIP_NO_CACHE_DIR=1 \
    STATIC_DIR=/app/frontend/dist \
    ENVIRONMENT=production \
    PORT=10000

WORKDIR /app/backend

# Install Python dependencies
COPY backend/requirements.txt ./
RUN pip install --upgrade pip && pip install -r requirements.txt

# Copy backend source and built frontend static bundle
COPY backend/app ./app
COPY --from=frontend-builder /app/frontend/dist /app/frontend/dist

# Run as a non-root user for security
RUN useradd --create-home --shell /bin/bash appuser \
    && mkdir -p /app/backend/data \
    && chown -R appuser:appuser /app

USER appuser

EXPOSE 10000

# Bind to 0.0.0.0 and honor Render's injected PORT environment variable
CMD ["sh", "-c", "exec uvicorn app.main:app --host 0.0.0.0 --port ${PORT:-10000} --proxy-headers --forwarded-allow-ips='*'"]
