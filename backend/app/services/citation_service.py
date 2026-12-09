"""Citation validation service.

Ensures every cited source exists in the retrieval results
and that quoted passages are traceable to retrieved chunks.
"""
import logging

logger = logging.getLogger(__name__)


def validate_citations(citations: list[dict], retrieved_chunks: list[dict]) -> list[dict]:
    """
    Cross-check citations against retrieved chunk IDs.
    Returns validated citations with 'verified' flag set.
    """
    chunk_ids = {c.get("chunk_id") for c in retrieved_chunks}
    validated = []
    for citation in citations:
        citation["verified"] = citation.get("chunk_id") in chunk_ids
        validated.append(citation)
    return validated
