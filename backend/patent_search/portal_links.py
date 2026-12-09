"""
IP SHAKTI SAHAYAK — Official Patent Portal Link Generator (Phase 8)
Generates direct and query links to official patent offices:
- IP India InPASS & Application Status Tracker
- WIPO PATENTSCOPE
- European Patent Office Espacenet
- Google Patents
- India Code (The Patents Act 1970)
- CSIR TKDL (Traditional Knowledge Digital Library)
"""
import urllib.parse
from typing import Dict, Optional


def generate_official_portal_links(query: str, publication_number: Optional[str] = None) -> Dict[str, str]:
    """
    Generate authoritative official search and verification links for a given query or patent.
    """
    encoded_query = urllib.parse.quote_plus(query.strip())
    encoded_pub = urllib.parse.quote_plus(publication_number.strip()) if publication_number else encoded_query

    links = {
        "IP India InPASS (Public Search)": "https://iprsearch.ipindia.gov.in/publicsearch",
        "IP India Application Status": "https://ipindia.gov.in/pages/patents/e-services/track-status",
        "IP India Patent Records": "https://ipindia.gov.in/pages/patents/publications/patent-information-records",
        "WIPO PATENTSCOPE": f"https://patentscope.wipo.int/search/en/result.jsf?query={encoded_pub}",
        "EPO Espacenet": f"https://worldwide.espacenet.com/patent/search?q={encoded_pub}",
        "Google Patents Record": f"https://patents.google.com/?q={encoded_pub}",
        "India Code (Patents Act, 1970)": "https://www.indiacode.nic.in/",
        "CSIR TKDL (Traditional Knowledge)": "https://tkdl.res.in",
        "National Biodiversity Authority (NBA)": "https://nbaindia.org",
    }
    return links


def generate_direct_patent_link(publication_number: str) -> str:
    """
    Generate the most authoritative direct document link for a specific publication number.
    """
    clean_pub = publication_number.strip().replace(" ", "")
    
    # Check if Indian patent
    if clean_pub.upper().startswith("IN"):
        # Direct link to Google Patents viewer or IP India InPASS portal
        return f"https://patents.google.com/patent/{clean_pub}/en"
    elif clean_pub.upper().startswith("WO"):
        # WIPO direct record
        return f"https://patentscope.wipo.int/search/en/detail.jsf?docId={clean_pub}"
    elif clean_pub.upper().startswith("EP"):
        # Espacenet direct record
        return f"https://worldwide.espacenet.com/patent/search/family/publication/{clean_pub}"
    else:
        # Cross-jurisdiction Google Patents viewer
        return f"https://patents.google.com/patent/{clean_pub}/en"
