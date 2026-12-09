"""LLM service — Ollama integration for answer generation.

Milestone 2 will complete this implementation.
"""
import logging
import httpx
from app.config import get_settings

logger = logging.getLogger(__name__)


class LLMService:
    """Calls the local Ollama server to generate grounded answers."""

    def __init__(self):
        self.settings = get_settings()
        logger.info("LLMService initialized | model=%s", self.settings.OLLAMA_MODEL)

    async def generate(
        self,
        question: str,
        context: str,
        language: str = "en",
        jurisdiction: str = "india",
    ) -> str:
        """Generate an evidence-grounded answer using retrieved context."""
        # TODO (Milestone 2): build prompt, call Ollama /api/generate, return text
        return (
            "LLM generation not yet implemented. "
            "Connect Ollama in Milestone 2."
        )

    async def health_check(self) -> bool:
        """Return True if Ollama is reachable and the model is available."""
        try:
            async with httpx.AsyncClient(timeout=5) as client:
                r = await client.get(f"{self.settings.OLLAMA_BASE_URL}/api/tags")
                return r.status_code == 200
        except Exception:
            return False


llm_service = LLMService()
