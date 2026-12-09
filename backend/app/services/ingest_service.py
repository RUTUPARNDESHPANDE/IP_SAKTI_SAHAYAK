"""Ingestion service — PDF/text processing and ChromaDB indexing.

Milestone 2 will complete this implementation.
"""
import logging
from pathlib import Path

logger = logging.getLogger(__name__)


class IngestService:
    """Handles PDF extraction, chunking, embedding, and ChromaDB storage."""

    def __init__(self):
        logger.warning("IngestService: Not yet implemented. Milestone 2 required.")

    def process(self, document_id: str, file_path: Path) -> dict:
        """
        Extract text, chunk, embed, and store in ChromaDB.
        Returns ingestion status dict.
        """
        # TODO (Milestone 2): PyMuPDF extract → chunk → embed → ChromaDB upsert
        return {"document_id": document_id, "status": "pending", "chunks_indexed": 0}


ingest_service = IngestService()
