"""POST /chat — Graph-augmented RAG question answering."""
import logging
from fastapi import APIRouter, HTTPException
from app.models.chat import ChatRequest, ChatResponse, Language, Jurisdiction

logger = logging.getLogger(__name__)
router = APIRouter()


@router.post("/chat", response_model=ChatResponse, summary="Graph-augmented RAG chat")
async def chat(request: ChatRequest) -> ChatResponse:
    """
    Accept a question, language, and jurisdiction.
    Returns a grounded answer with citations and related graph entities.

    NOTE: Full RAG + graph pipeline is wired in Milestone 2 & 3.
    This endpoint is functional and returns a structured stub.
    """
    logger.info(
        "Chat request | lang=%s | jurisdiction=%s | q_len=%d",
        request.language,
        request.jurisdiction,
        len(request.question),
    )
    # TODO (Milestone 2): call rag_service.retrieve() + llm_service.generate()
    # TODO (Milestone 3): call graph_service.search() + graph_service.traverse()
    return ChatResponse(
        answer=(
            "The IP-SAKTI RAG pipeline is being set up. "
            "Full answers will be available after Milestone 2 (ChromaDB + Ollama)."
        ),
        language=request.language,
        jurisdiction=request.jurisdiction,
        citations=[],
        related_entities=[],
        confidence_level="insufficient",
        expert_review_recommended=True,
    )
