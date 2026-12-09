"""POST /search — Semantic document retrieval."""
import logging
from typing import Optional
from fastapi import APIRouter, Query
from pydantic import BaseModel, Field

logger = logging.getLogger(__name__)
router = APIRouter()


class SearchRequest(BaseModel):
    query: str = Field(..., min_length=1, max_length=1000)
    language: str = Field("en")
    jurisdiction: Optional[str] = None
    document_category: Optional[str] = None
    top_k: int = Field(5, ge=1, le=20)


class SearchHit(BaseModel):
    chunk_id: str
    source_id: str
    title: str
    excerpt: str
    score: float
    page: Optional[int] = None
    section: Optional[str] = None


class SearchResponse(BaseModel):
    hits: list[SearchHit]
    total: int
    query: str


@router.post("/search", response_model=SearchResponse, summary="Semantic document search")
async def search(request: SearchRequest) -> SearchResponse:
    """Retrieve semantically relevant document passages from ChromaDB."""
    logger.info("Search | query_len=%d | top_k=%d", len(request.query), request.top_k)
    # TODO (Milestone 2): call rag_service.retrieve()
    return SearchResponse(hits=[], total=0, query=request.query)
