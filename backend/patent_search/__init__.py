"""
IP SHAKTI SAHAYAK — Live Patent Search Module
"""
from patent_search.models import PatentRecord, PatentCitation, PatentSearchResult
from patent_search.live_searcher import LivePatentSearcher
from patent_search.verified_registry import VerifiedPatentRegistry
from patent_search.expiry_calculator import calculate_estimated_expiry
from patent_search.ownership_verifier import format_ownership_details
from patent_search.portal_links import generate_official_portal_links, generate_direct_patent_link

__all__ = [
    "PatentRecord",
    "PatentCitation",
    "PatentSearchResult",
    "LivePatentSearcher",
    "VerifiedPatentRegistry",
    "calculate_estimated_expiry",
    "format_ownership_details",
    "generate_official_portal_links",
    "generate_direct_patent_link",
]
