"""POST /classify — Ayurveda formulation guidance questionnaire."""
import logging
from typing import Optional
from fastapi import APIRouter
from pydantic import BaseModel, Field

logger = logging.getLogger(__name__)
router = APIRouter()


class FormulationRequest(BaseModel):
    name: str = Field(..., description="Formulation or product name")
    ingredients: list[str] = Field(default_factory=list)
    intended_use: str = Field(...)
    is_traditional: Optional[bool] = None
    ip_interest: list[str] = Field(
        default_factory=list,
        description="patent | trademark | design | regulation | commercialisation",
    )
    biological_resources_involved: bool = False
    jurisdiction: str = Field("india")
    language: str = Field("en")


class FormulationGuidance(BaseModel):
    summary: str
    relevant_ip_categories: list[str]
    traditional_knowledge_issues: list[str]
    abs_considerations: list[str]
    relevant_authorities: list[str]
    missing_information: list[str]
    suggested_next_steps: list[str]
    professional_review_recommended: bool
    disclaimer: str


@router.post("/classify", response_model=FormulationGuidance, summary="Formulation guidance")
async def classify(request: FormulationRequest) -> FormulationGuidance:
    """Return informational IP guidance for an Ayurvedic formulation."""
    logger.info("Classify | name=%s | jurisdiction=%s", request.name, request.jurisdiction)
    # TODO (Milestone 4): integrate RAG + graph retrieval for guidance
    return FormulationGuidance(
        summary=f"Received formulation: '{request.name}'. Full guidance pipeline is being built.",
        relevant_ip_categories=[],
        traditional_knowledge_issues=[],
        abs_considerations=[],
        relevant_authorities=["IP India", "Ministry of Ayush"],
        missing_information=[],
        suggested_next_steps=["Consult a registered IP attorney."],
        professional_review_recommended=True,
        disclaimer="Informational only. Not legal advice.",
    )
