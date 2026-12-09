"""
IP SHAKTI SAHAYAK — Multilingual Patent Query Normalizer (Phase 11)
Extracts English patent search terms from Kannada and Hindi queries while preserving:
- Original technical and patent numbers
- Proper names (inventors, applicants)
- Legal sections
"""
import re
from typing import Dict, List, Optional

# Common multilingual legal & technology mappings
MULTILINGUAL_PATENT_TERMS = {
    # Kannada terms
    "ಪೇಟೆಂಟ್": "patent",
    "ಪೇಟೆಂಟ್‌ಗಳನ್ನು": "patents",
    "ಕೃತಕ ಬುದ್ಧಿಮತ್ತೆ": "artificial intelligence AI",
    "ವೈದ್ಯಕೀಯ": "medical healthcare",
    "ರೋಗನಿರ್ಣಯ": "diagnosis diagnostic",
    "ಆಯುರ್ವೇದ": "ayurveda ayurvedic",
    "ಆಯುರ್ವೇದಿಕ್": "ayurvedic",
    "ಔಷಧ": "medicine formulation pharmaceutical",
    "ಗಿಡಮೂಲಿಕೆ": "herbal extract plant",
    "ಅರಿಶಿನ": "turmeric curcumin",
    "ಅಶ್ವಗಂಧ": "ashwagandha withania",
    "ಬೇವಿನ": "neem",
    "ಬೇವಿನ ಮರ": "neem azadirachta",
    "ಸಾರ": "extract",
    "ತ್ರಿಫಲ": "triphala herbal",
    "ಮಧುಮೇಹ": "diabetes glycemic",
    "ಸಾಂಪ್ರದಾಯಿಕ ಜ್ಞಾನ": "traditional knowledge TKDL",
    "ಸಂಶೋಧಕ": "inventor",
    "ಅರ್ಜಿದಾರ": "applicant",
    "ಮಾಲೀಕ": "patentee owner",
    "ಅವಧಿ ಮುಕ್ತಾಯ": "expiry expiration",
    
    # Hindi terms
    "पेटेंट": "patent",
    "पेटेंटों": "patents",
    "आर्टिफिशियल इंटेलिजेंस": "artificial intelligence AI",
    "एआई": "AI",
    "चिकित्सा": "medical healthcare",
    "निदान": "diagnosis diagnostic",
    "आयुर्वेद": "ayurveda ayurvedic",
    "आयुर्वेदिक": "ayurvedic",
    "दवा": "medicine formulation pharmaceutical",
    "औषधि": "medicine herbal formulation",
    "जड़ी-बूटी": "herbal extract plant",
    "हल्दी": "turmeric curcumin",
    "अश्वगंधा": "ashwagandha withania",
    "नीम": "neem azadirachta",
    "अर्क": "extract",
    "त्रिफला": "triphala herbal",
    "मधुमेह": "diabetes glycemic",
    "पारंपरिक ज्ञान": "traditional knowledge TKDL",
    "आविष्कारक": "inventor",
    "आवेदक": "applicant",
    "समाप्ति": "expiry expiration",
}


def normalize_multilingual_patent_query(query: str) -> str:
    """
    Produce normalized English search terms from Kannada/Hindi text for patent searching,
    preserving all alphanumeric patent numbers and English terms.
    """
    clean_q = query.strip()
    english_terms = []

    # Preserve any patent numbers, section references, or English words already present
    latin_words = re.findall(r'[A-Za-z0-9_\-\/,]+', clean_q)
    if latin_words:
        english_terms.extend([w.rstrip(',') for w in latin_words if w.rstrip(',')])

    # Match multilingual terms
    for term, replacement in MULTILINGUAL_PATENT_TERMS.items():
        if term in clean_q:
            english_terms.append(replacement)

    if english_terms:
        normalized = " ".join(english_terms)
        return normalized
    
    return clean_q
