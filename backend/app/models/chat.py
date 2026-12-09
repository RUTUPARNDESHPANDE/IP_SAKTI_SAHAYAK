"""Pydantic schemas for the /chat endpoint."""
from enum import Enum
from typing import Optional
from pydantic import BaseModel, Field


class Language(str, Enum):
    english = "en"
    kannada = "kn"
    hindi = "hi"


class Jurisdiction(str, Enum):
    india = "india"
    international = "international"


class ChatRequest(BaseModel):
    question: str = Field(..., min_length=1, max_length=2000, description="User question")
    language: Language = Field(Language.english, description="Response language")
    jurisdiction: Jurisdiction = Field(Jurisdiction.india, description="Jurisdiction context")
    session_id: Optional[str] = Field(None, description="Optional session identifier")

    model_config = {"json_schema_extra": {
        "example": {
            "question": "Can an Ayurvedic formulation be patented in India?",
            "language": "en",
            "jurisdiction": "india",
        }
    }}


class CitationItem(BaseModel):
    source_id: str
    title: str
    page: Optional[int] = None
    section: Optional[str] = None
    url: Optional[str] = None
    excerpt: Optional[str] = None
    verified: bool = False


class ChatResponse(BaseModel):
    answer: str
    language: Language
    jurisdiction: Jurisdiction
    citations: list[CitationItem] = []
    related_entities: list[str] = []
    confidence_level: str = Field(
        "low",
        description="Evidence sufficiency: high | medium | low | insufficient",
    )
    expert_review_recommended: bool = False
    disclaimer: str = (
        "This response is informational only and is not a substitute for "
        "qualified legal advice. Consult a registered IP attorney or relevant "
        "authority for your specific situation."
    )
