"""POST /abs-check — Biodiversity and ABS guidance questionnaire."""
import logging
from typing import Optional
from fastapi import APIRouter
from pydantic import BaseModel, Field

logger = logging.getLogger(__name__)
router = APIRouter()


class ABSRequest(BaseModel):
    biological_resource: str = Field(...)
    country_of_origin: Optional[str] = None
    obtained_domestically: Optional[bool] = None
    purpose: str = Field("research", description="research | commercial | other")
    entity_type: str = Field("individual", description="individual | institution | company | other")
    associated_with_traditional_knowledge: bool = False
    provenance_known: bool = False
    jurisdiction: str = Field("india")
    language: str = Field("en")


class ABSGuidance(BaseModel):
    relevant_legislation: list[str]
    applicable_abs_questions: list[str]
    relevant_authorities: list[str]
    missing_facts: list[str]
    official_links: list[str]
    escalation_recommended: bool
    disclaimer: str


@router.post("/abs-check", response_model=ABSGuidance, summary="ABS guidance")
async def abs_check(request: ABSRequest) -> ABSGuidance:
    """Return informational ABS guidance for biological resource use."""
    logger.info("ABS check | resource=%s | jurisdiction=%s", request.biological_resource, request.jurisdiction)
    # TODO (Milestone 4): retrieve relevant provisions from ChromaDB + graph
    return ABSGuidance(
        relevant_legislation=["Biological Diversity Act, 2002 (India)"],
        applicable_abs_questions=[
            "Is prior approval from the National Biodiversity Authority required?"
        ],
        relevant_authorities=["National Biodiversity Authority"],
        missing_facts=[],
        official_links=["https://nbaindia.org/"],
        escalation_recommended=True,
        disclaimer="Informational only. Not legal advice.",
    )
