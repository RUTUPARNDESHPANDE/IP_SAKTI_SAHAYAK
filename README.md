---
title: IP SHAKTI SAHAYAK
emoji: 🌿
colorFrom: blue
colorTo: teal
sdk: docker
app_port: 7860
pinned: false
---

# IP-SAKTI Sahayak

**Multilingual Graph-Augmented RAG Assistant for Ayurveda Intellectual Property and Regulatory Guidance**

> Informational only. Not a substitute for qualified legal advice.

## Prerequisites

- Python 3.11+
- Node.js 20+ and npm 10+
- [Ollama](https://ollama.com/) installed and running
- Neo4j Community Edition 5.x (optional for Milestone 1)

## Quick Start

### 1. Clone the repository

```powershell
git clone <your-repo-url>
cd ip-sakti
```

### 2. Backend setup

```powershell
cd backend
python -m venv .venv
.venv\Scripts\Activate.ps1
pip install -r requirements.txt
Copy-Item .env.example .env   # then edit .env with your values
uvicorn app.main:app --reload --port 8000
```

### 3. Frontend setup

```powershell
cd frontend
npm install
npm run dev
```

Open http://localhost:5173. The header shows **Backend OK** when FastAPI is reachable.

### 4. Run backend tests

```powershell
cd backend
pytest tests/ -v
```

## Architecture

See [docs/architecture.md](docs/architecture.md).

## Milestone Progress

| Milestone | Status |
|-----------|--------|
| 1. Foundation (FastAPI + React) | ✅ Complete |
| 2. RAG Pipeline (ChromaDB + Ollama) | 🔧 Next |
| 3. Knowledge Graph (Neo4j) | ⏳ Pending |
| 4. Graph-Augmented Chat | ⏳ Pending |
| 5. Domain Workflows | ⏳ Pending |
| 6. Graph Explorer UI | ⏳ Pending |
| 7. Testing & Evaluation | ⏳ Pending |
| 8. Polish & Docs | ⏳ Pending |

## Team

| Member | Role |
|--------|------|
| 1 | Frontend |
| 2 | RAG Pipeline |
| 3 | Knowledge Graph |
| 4 | Backend Integration & Evaluation |
