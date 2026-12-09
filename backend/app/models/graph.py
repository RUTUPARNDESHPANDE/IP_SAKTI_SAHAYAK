"""Pydantic schemas for knowledge graph entities."""
from typing import Optional, Any
from enum import Enum
from pydantic import BaseModel, Field


class NodeType(str, Enum):
    formulation = "Formulation"
    ingredient = "Ingredient"
    biological_resource = "BiologicalResource"
    traditional_knowledge = "TraditionalKnowledge"
    ip_right = "IPRight"
    legal_provision = "LegalProvision"
    legislation = "Legislation"
    regulation = "Regulation"
    treaty = "Treaty"
    authority = "Authority"
    source_document = "SourceDocument"
    research_record = "ResearchRecord"
    jurisdiction = "Jurisdiction"
    regulatory_requirement = "RegulatoryRequirement"


class GraphEntity(BaseModel):
    entity_id: str
    name: str
    node_type: NodeType
    aliases: list[str] = []
    jurisdiction: Optional[str] = None
    description: Optional[str] = None
    properties: dict[str, Any] = {}
    verified: bool = False


class GraphRelationship(BaseModel):
    source_id: str
    target_id: str
    relation_type: str
    source_document: Optional[str] = None
    page: Optional[int] = None
    section: Optional[str] = None
    verified: bool = False
    effective_date: Optional[str] = None


class GraphNeighborsResponse(BaseModel):
    entity: GraphEntity
    relationships: list[GraphRelationship]
    neighbors: list[GraphEntity]


class GraphSearchResponse(BaseModel):
    results: list[GraphEntity]
    total: int
