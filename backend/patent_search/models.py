"""
IP SHAKTI SAHAYAK — Patent Research Data Models
Structured data representations for verified patent records and search parameters.
"""
from typing import List, Optional, Dict, Any
from pydantic import BaseModel, Field


class PatentCitation(BaseModel):
    """Prior art or cited reference."""
    title: str = Field(..., description="Title of the cited patent or publication")
    publication_number: Optional[str] = Field(None, description="Patent/publication number if available")
    inventor_or_author: Optional[str] = Field(None, description="Inventor, author or applicant")
    date: Optional[str] = Field(None, description="Citation date if confirmed")
    relationship: str = Field("Cited by applicant/examiner", description="Relationship: Cited by applicant, Cited by examiner, etc.")
    source_url: Optional[str] = Field(None, description="Direct URL to citation")


class PatentRecord(BaseModel):
    """Authoritative, verified patent record."""
    title: str = Field(..., description="Official patent title")
    patent_number: Optional[str] = Field(None, description="Granted patent number if granted")
    application_number: Optional[str] = Field(None, description="Official patent application number")
    publication_number: str = Field(..., description="Publication number (e.g. IN2013MU02657A, US12014816B2)")
    
    # Ownership distinctions (Phase 5)
    inventors: List[str] = Field(default_factory=list, description="Person(s) who contributed the technical invention")
    applicant: str = Field(..., description="Original applicant / entity who filed the application")
    current_patentee: Optional[str] = Field(None, description="Current patent owner only if independently verified")
    ownership_status_note: str = Field(
        "Current ownership could not be independently verified from the retrieved record.",
        description="Explicit note regarding whether current assignment has been verified"
    )
    
    jurisdiction: str = Field(..., description="Applicable patent jurisdiction (India, WIPO/PCT, US, EP, etc.)")
    country_code: str = Field("IN", description="ISO country code (IN, WO, US, EP)")
    
    # Dates (Phase 6)
    filing_date: Optional[str] = Field(None, description="Official filing date (YYYY-MM-DD)")
    priority_date: Optional[str] = Field(None, description="Priority filing date (YYYY-MM-DD)")
    publication_date: Optional[str] = Field(None, description="Date of publication (YYYY-MM-DD)")
    grant_date: Optional[str] = Field(None, description="Date of grant (None if pending/application)")
    status: str = Field("Published Application", description="Legal status: Granted, Published / Pending Examination, Revoked, Expired")
    
    classification: Optional[str] = Field(None, description="IPC / CPC Classification (e.g. A61K 36/00, G16H 50/20)")
    relevant_legal_provisions: List[str] = Field(default_factory=list, description="Relevant statutory provisions (e.g. §3(p), §3(e), §3(d), §11A)")
    
    # Disclosure & Scope
    abstract: str = Field(..., description="Official abstract of the invention")
    explanation: Optional[str] = Field(None, description="Plain language explanation of the invention")
    claims_overview: Optional[str] = Field(None, description="Summary of principal claims")
    
    # Citations (Phase 7)
    citations: List[PatentCitation] = Field(default_factory=list, description="Verified prior art / patent citation references")
    citations_available: bool = Field(True, description="Whether citation records were available in source")
    
    # Expiration (Phase 6)
    estimated_expiration_date: Optional[str] = Field(None, description="Estimated expiry date calculated under 20-year rule")
    expiry_disclaimer: str = Field(
        "Calculated under the general 20-year patent term rule from the recorded filing date. This is an estimate, not confirmation of the patent's current enforceability. Please verify the official register.",
        description="Mandatory statutory expiration disclaimer"
    )
    
    # Official Source Links (Phase 8)
    official_record_link: str = Field(..., description="Direct link to official patent office record or publication")
    official_pdf_link: Optional[str] = Field(None, description="Direct link to official specification PDF if available")
    inpass_search_link: str = Field(..., description="Link to IP India InPASS official portal")
    patentscope_search_link: str = Field(..., description="Link to WIPO PATENTSCOPE portal")
    espacenet_search_link: str = Field(..., description="Link to EPO Espacenet portal")
    additional_links: Dict[str, str] = Field(default_factory=dict, description="Additional verified references")


class PatentSearchResult(BaseModel):
    """Overall patent research output."""
    query: str
    jurisdiction: str = "All"
    total_found: int = 0
    records: List[PatentRecord] = Field(default_factory=list)
    search_strategy: str = "Hybrid verified repository + Live literature lookup + Official portal link generation"
    official_portals: Dict[str, str] = Field(default_factory=dict)
    disclaimer: str = (
        "Informational patent intelligence only. Patent grants, ownership changes, and legal statuses "
        "must be verified with the official register of the respective patent office (IP India, WIPO, EPO, USPTO)."
    )
