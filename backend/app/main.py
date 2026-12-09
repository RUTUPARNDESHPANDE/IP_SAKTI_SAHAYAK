"""IP-SAKTI Sahayak — FastAPI application entry point."""
import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import get_settings
from app.routers import chat, search, sources, graph, classify, abs_check, admin

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s | %(levelname)s | %(name)s | %(message)s",
)
logger = logging.getLogger(__name__)

settings = get_settings()


@asynccontextmanager
async def lifespan(app: FastAPI):
    logger.info("Starting up IP-SAKTI Sahayak backend...")
    yield
    logger.info("Shutting down IP-SAKTI Sahayak backend...")


app = FastAPI(
    title=settings.APP_NAME,
    version=settings.APP_VERSION,
    description=(
        "Multilingual Graph-Augmented RAG Assistant for Ayurveda "
        "Intellectual Property and Regulatory Guidance. "
        "Informational use only — not a substitute for qualified legal advice."
    ),
    lifespan=lifespan,
)

# CORS — allow the Vite dev server
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.ALLOWED_ORIGINS.split(","),
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Routers
app.include_router(chat.router, tags=["Chat"])
app.include_router(search.router, tags=["Search"])
app.include_router(sources.router, tags=["Sources"])
app.include_router(graph.router, tags=["Graph"])
app.include_router(classify.router, tags=["Classify"])
app.include_router(abs_check.router, tags=["ABS"])
app.include_router(admin.router, prefix="/admin", tags=["Admin"])


@app.get("/health", summary="Health check")
async def health():
    """Return application name, version, and status."""
    return {
        "status": "ok",
        "app": settings.APP_NAME,
        "version": settings.APP_VERSION,
    }
