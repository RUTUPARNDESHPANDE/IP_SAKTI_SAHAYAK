"""RAG service — ChromaDB retrieval and embedding.

Milestone 2 will complete this implementation.
Currently provides interface stubs so the rest of the app can import it.
"""
import logging
from typing import Optional

logger = logging.getLogger(__name__)


class RAGService:
    """Manages document embeddings and semantic retrieval via ChromaDB."""

    def __init__(self):
        self._ready = False
        logger.warning("RAGService: ChromaDB not yet connected. Milestone 2 required.")

    def retrieve(
        self,
        query: str,
        language: str = "en",
        jurisdiction: Optional[str] = None,
        top_k: int = 5,
    ) -> list[dict]:
        """Return top-k relevant document chunks for the query."""
        # TODO (Milestone 2): embed query → ChromaDB.query() → return hits
        logger.debug("RAGService.retrieve called (stub) | query_len=%d", len(query))
        return []


# Module-level singleton — wired into routers in later milestones
rag_service = RAGService()
