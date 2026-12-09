"""
IP SHAKTI SAHAYAK — Patent Dates & Expiration Calculator (Phase 6)
Computes estimated patent expiry adhering strictly to statutory rules:
- General 20-year term from filing date for Indian & international patents.
- Strict requirement for verified filing date.
- Explicit non-binding estimation disclaimer.
"""
from datetime import datetime, date
from typing import Optional, Tuple
import logging

logger = logging.getLogger(__name__)


def calculate_estimated_expiry(filing_date_str: Optional[str], country_code: str = "IN") -> Tuple[Optional[str], str]:
    """
    Calculate estimated patent expiration date under statutory rules.
    
    Parameters:
        filing_date_str: Date string in 'YYYY-MM-DD' or 'YYYY' format.
        country_code: Country code ('IN', 'WO', 'US', 'EP').
        
    Returns:
        (estimated_date_str, disclaimer_statement)
    """
    if not filing_date_str or filing_date_str.strip().lower() in ["none", "unknown", "n/a", ""]:
        return None, "Filing date not confirmed in record; expiration date could not be calculated."
    
    filing_date_str = filing_date_str.strip()
    
    # Try parsing date formats
    filing_dt = None
    for fmt in ("%Y-%m-%d", "%Y/%m/%d", "%d-%m-%Y", "%d/%m/%Y", "%Y"):
        try:
            filing_dt = datetime.strptime(filing_date_str, fmt).date()
            break
        except ValueError:
            continue
            
    if not filing_dt:
        return None, f"Could not parse filing date '{filing_date_str}' for expiry calculation."
    
    # Statutory patent term: In India (Section 53 of Patents Act 1970) and TRIPS-compliant jurisdictions,
    # the general term of every patent is 20 years from the date of filing of application.
    # For PCT national phase entries, it is 20 years from the international filing date.
    try:
        # Add 20 years
        expiry_year = filing_dt.year + 20
        # Handle leap year Feb 29 edge-case
        if filing_dt.month == 2 and filing_dt.day == 29:
            expiry_date = date(expiry_year, 2, 28)
        else:
            expiry_date = date(expiry_year, filing_dt.month, filing_dt.day)
            
        formatted_date = expiry_date.strftime("%d %B %Y")
        
        disclaimer = (
            f"Estimated patent expiry: approximately {formatted_date}, calculated under the general "
            f"20-year patent term rule from the recorded filing date ({filing_dt.strftime('%d %B %Y')}). "
            f"This is an estimate, not confirmation of the patent's current enforceability. "
            f"Enforceability depends on payment of annual renewal fees, examination outcome, and official status. "
            f"Please verify the official register."
        )
        return formatted_date, disclaimer
    except Exception as e:
        logger.error(f"Error calculating patent expiry for {filing_date_str}: {e}")
        return None, "Error computing patent expiry date."
