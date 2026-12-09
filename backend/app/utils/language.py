"""Language detection and validation utilities."""
import logging

logger = logging.getLogger(__name__)

SUPPORTED_LANGUAGES = {"en", "kn", "hi"}


def is_supported(lang_code: str) -> bool:
    return lang_code in SUPPORTED_LANGUAGES


def detect_language(text: str) -> str:
    """
    Heuristic language detection — returns 'en', 'kn', or 'hi'.
    In Milestone 2, replace with langdetect or a multilingual model.
    """
    # Rough Unicode-range detection
    kannada_chars = sum(1 for c in text if '\u0C80' <= c <= '\u0CFF')
    devanagari_chars = sum(1 for c in text if '\u0900' <= c <= '\u097F')
    total = len(text)
    if total == 0:
        return "en"
    if kannada_chars / total > 0.1:
        return "kn"
    if devanagari_chars / total > 0.1:
        return "hi"
    return "en"
