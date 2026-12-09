"""Privacy-aware logging utilities.

Do not log question text by default to protect potentially
confidential invention descriptions.
"""
import logging

logger = logging.getLogger(__name__)


def log_request_summary(endpoint: str, language: str, jurisdiction: str, q_len: int):
    """Log minimal, non-sensitive request metadata."""
    logger.info(
        "Request | endpoint=%s | lang=%s | jurisdiction=%s | q_len=%d",
        endpoint,
        language,
        jurisdiction,
        q_len,
    )
