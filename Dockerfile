# Stage 1: Build Vite + React frontend
FROM node:20-alpine AS frontend-builder
WORKDIR /app/frontend
COPY frontend/package*.json ./
RUN npm ci
COPY frontend/ ./
RUN npm run build

# Stage 2: Python backend + pre-cached multilingual RAG + built frontend
FROM python:3.11-slim

RUN apt-get update && apt-get install -y --no-install-recommends \
    build-essential \
    libsndfile1 \
    libportaudio2 \
    ffmpeg \
    && rm -rf /var/lib/apt/lists/*

# Non-root user required by Hugging Face Spaces (UID 1000)
RUN useradd -m -u 1000 user
WORKDIR /app

COPY backend/requirements.txt ./backend/requirements.txt
RUN pip install --no-cache-dir -r ./backend/requirements.txt

COPY --chown=user:user backend ./backend
COPY --from=frontend-builder --chown=user:user /app/frontend/dist ./frontend/dist

USER user
ENV HOME=/home/user \
    PYTHONUNBUFFERED=1

# Pre-download embedding model into user's cache so startup is fast & offline-ready
RUN python -c "from sentence_transformers import SentenceTransformer; SentenceTransformer('sentence-transformers/paraphrase-multilingual-MiniLM-L12-v2')"

ENV HF_HUB_OFFLINE=1 \
    TRANSFORMERS_OFFLINE=1

WORKDIR /app/backend
EXPOSE 7860

CMD ["sh", "-c", "uvicorn main:app --host 0.0.0.0 --port ${PORT:-7860}"]
