"""GET /sources — Source document listing and detail."""
import logging
from fastapi import APIRouter, HTTPException
from app.models.source import SourceDocument, SourceListResponse

logger = logging.getLogger(__name__)
router = APIRouter()

# In-memory stub — replaced by ChromaDB metadata in Milestone 2
SOURCE_REGISTRY: list[SourceDocument] = []


@router.get("/sources", response_model=SourceListResponse, summary="List available sources")
async def list_sources():
    return SourceListResponse(total=len(SOURCE_REGISTRY), sources=SOURCE_REGISTRY)


@router.get("/sources/{source_id}", response_model=SourceDocument, summary="Source detail")
async def get_source(source_id: str):
    for src in SOURCE_REGISTRY:
        if src.document_id == source_id:
            return src
    raise HTTPException(status_code=404, detail=f"Source '{source_id}' not found.")
