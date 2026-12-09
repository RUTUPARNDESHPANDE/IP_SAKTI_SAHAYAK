"""Pydantic schemas for admin endpoints."""
from typing import Optional
from pydantic import BaseModel


class IngestionStatus(BaseModel):
    document_id: str
    status: str  # pending | processing | done | failed
    error: Optional[str] = None
    chunks_indexed: int = 0


class AdminStatusResponse(BaseModel):
    indexed_documents: int
    failed_ingestions: int
    graph_entity_count: int
    graph_relationship_count: int
    verified_sources: int
    unverified_sources: int
    system_status: str
