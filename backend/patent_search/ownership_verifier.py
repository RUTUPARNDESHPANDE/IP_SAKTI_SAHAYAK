"""
IP SHAKTI SAHAYAK — Patent Ownership & Role Distinction (Phase 5)
Distinguishes between:
- Inventor (contributor to technical invention)
- Applicant (entity/person who filed the application)
- Patentee / Patent Holder (confirmed current owner)
- Assignee (entity to whom rights were assigned)
"""
from typing import Dict, Any, Optional


def format_ownership_details(record: Dict[str, Any]) -> Dict[str, str]:
    """
    Format ownership details strictly complying with Phase 5 guidelines.
    """
    inventors = record.get("inventors", [])
    applicant = record.get("applicant", "Not specified in retrieved record")
    current_patentee = record.get("current_patentee")
    
    inventor_str = ", ".join(inventors) if inventors else "Not specified in retrieved record"
    
    if current_patentee:
        patentee_str = f"Verified Patentee/Owner: {current_patentee}"
        ownership_note = "Current ownership verified against published patent register."
    else:
        patentee_str = f"Original applicant listed in the patent record: {applicant}"
        ownership_note = (
            "Current ownership could not be independently verified from the retrieved record. "
            "Patent ownership may be subject to subsequent assignments, licenses, or legal transfers. "
            "Verify current title on the official Patent Office register."
        )
        
    return {
        "inventor_display": inventor_str,
        "applicant_display": applicant,
        "patentee_display": patentee_str,
        "ownership_note": ownership_note,
    }
