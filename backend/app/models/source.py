"""Pydantic schemas for source document management."""
from typing import Optional
from datetime import date
from enum import Enum
from pydantic import BaseModel, Field, AnyHttpUrl


class DocumentCategory(str, Enum):
    legislation = "legislation"
    regulation = "regulation"
    treaty = "treaty"
    guideline = "guideline"
    circular = "circular"
    notification = "notification"
    other = "other"


class VerificationStatus(str, Enum):
    verified = "verified"
    unverified = "unverified"
    outdated = "outdated"


class SourceDocument(BaseModel):
    document_id: str
    title: str
    official_url: Optional[str] = None
    issuing_authority: str
    jurisdiction: str
    category: DocumentCategory
    publication_date: Optional[date] = None
    effective_date: Optional[date] = None
    amendment_date: Optional[date] = None
    retrieval_date: Optional[date] = None
    version: Optional[str] = None
    verification_status: VerificationStatus = VerificationStatus.unverified


class SourceListResponse(BaseModel):
    total: int
    sources: list[SourceDocument]
