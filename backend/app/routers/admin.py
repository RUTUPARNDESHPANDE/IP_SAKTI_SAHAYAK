"""Admin endpoints — protected by API key header."""
import logging
import os
from pathlib import Path
from fastapi import APIRouter, HTTPException, Header, UploadFile, File, Depends
from app.config import get_settings
from app.models.admin import AdminStatusResponse, IngestionStatus

logger = logging.getLogger(__name__)
router = APIRouter()


def require_admin(x_admin_key: str = Header(...)):
    settings = get_settings()
    if x_admin_key != settings.ADMIN_API_KEY:
        raise HTTPException(status_code=403, detail="Invalid admin API key.")


@router.post("/upload", summary="Upload a source document (admin only)")
async def upload_document(
    file: UploadFile = File(...),
    _=Depends(require_admin),
):
    """Upload an authorized source PDF or text document."""
    settings = get_settings()
    if file.content_type not in ("application/pdf", "text/plain"):
        raise HTTPException(status_code=400, detail="Only PDF and plain text files are accepted.")
    max_bytes = settings.MAX_UPLOAD_MB * 1024 * 1024
    upload_dir = Path(settings.UPLOAD_DIR)
    upload_dir.mkdir(parents=True, exist_ok=True)
    safe_name = Path(file.filename).name
    dest = upload_dir / safe_name
    content = await file.read()
    if len(content) > max_bytes:
        raise HTTPException(status_code=413, detail=f"File exceeds {settings.MAX_UPLOAD_MB} MB limit.")
    dest.write_bytes(content)
    logger.info("Uploaded: %s (%d bytes)", safe_name, len(content))
    return {"filename": safe_name, "size_bytes": len(content), "status": "uploaded"}


@router.post("/ingest/{document_id}", response_model=IngestionStatus, summary="Ingest a document (admin only)")
async def ingest_document(document_id: str, _=Depends(require_admin)):
    """Queue a document for processing and indexing into ChromaDB."""
    # TODO (Milestone 2): call ingest_service.process(document_id)
    return IngestionStatus(document_id=document_id, status="pending", chunks_indexed=0)


@router.get("/status", response_model=AdminStatusResponse, summary="Admin status (admin only)")
async def admin_status(_=Depends(require_admin)):
    """Return ingestion, graph, and system health metrics."""
    # TODO (Milestone 2/3): query ChromaDB and Neo4j for real counts
    return AdminStatusResponse(
        indexed_documents=0,
        failed_ingestions=0,
        graph_entity_count=0,
        graph_relationship_count=0,
        verified_sources=0,
        unverified_sources=0,
        system_status="initializing",
    )
