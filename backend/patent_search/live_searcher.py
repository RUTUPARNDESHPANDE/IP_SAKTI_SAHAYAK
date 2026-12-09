"""
IP SHAKTI SAHAYAK — Live Patent Search & Research Engine (Phase 3 & Phase 12)
Orchestrates live patent research:
1. Multi-field search across verified registry (Ayurveda, AI in healthcare, tech, Indian patents).
2. Live prior-art and literature retrieval from OpenAlex and Crossref APIs.
3. Official portal search link generation for IP India InPASS, WIPO PATENTSCOPE, Espacenet.
4. Generates structured output strictly adhering to Phase 4, Phase 5, Phase 6, Phase 7, Phase 8.
"""
import re
import logging
import urllib.parse
from typing import List, Dict, Any, Optional

import requests
from patent_search.models import PatentRecord, PatentCitation, PatentSearchResult
from patent_search.verified_registry import VerifiedPatentRegistry
from patent_search.portal_links import generate_official_portal_links, generate_direct_patent_link
from patent_search.expiry_calculator import calculate_estimated_expiry
from patent_search.normalizer import normalize_multilingual_patent_query

logger = logging.getLogger(__name__)


class LivePatentSearcher:
    """Live patent research coordinator."""

    def __init__(self):
        self.registry = VerifiedPatentRegistry()

    def search(
        self,
        query: str,
        jurisdiction: str = "All",
        inventor: Optional[str] = None,
        applicant: Optional[str] = None,
        max_results: int = 4
    ) -> PatentSearchResult:
        """
        Execute comprehensive patent search across verified repositories and live literature.
        """
        clean_query = query.strip()
        normalized_query = normalize_multilingual_patent_query(clean_query)
        effective_search_query = normalized_query or clean_query
        logger.info(f"Executing patent search: '{clean_query}' (effective: '{effective_search_query}'), jurisdiction={jurisdiction}")

        # 1. Parse query for specific filters if not explicitly provided
        extracted_inventor = inventor or self._extract_inventor(clean_query)
        extracted_applicant = applicant or self._extract_applicant(clean_query)

        # 2. Check for exact patent number in query
        number_match = self._extract_patent_number(clean_query)
        matched_records: List[PatentRecord] = []

        if number_match:
            exact_record = self.registry.get_by_number(number_match)
            if exact_record:
                matched_records.append(exact_record)

        # 3. Search verified registry using effective search terms
        registry_matches = self.registry.search(
            query=effective_search_query,
            inventor=extracted_inventor,
            applicant=extracted_applicant,
            country="IN" if "india" in jurisdiction.lower() or "indian" in clean_query.lower() else None,
            max_results=max_results
        )

        for rec in registry_matches:
            if rec.publication_number not in [r.publication_number for r in matched_records]:
                matched_records.append(rec)

        # 3b. Live EuropePMC Patent API (SRC:PAT) fallback/augmentation when:
        #     - a specific patent number was requested and not found locally, OR
        #     - general topical search returned < 2 local records
        should_query_live = (
            (number_match and not matched_records)
            or (not number_match and len(matched_records) < 2 and not extracted_inventor and not extracted_applicant)
        )
        if should_query_live:
            live_epmc = self._search_europepmc_patents(
                number_match or effective_search_query,
                max_results=max_results - len(matched_records)
            )
            for rec in live_epmc:
                if rec.publication_number not in [r.publication_number for r in matched_records]:
                    matched_records.append(rec)

        # 4. If query asks for prior art or academic citations, query OpenAlex for real citations
        if any(term in clean_query.lower() for term in ["prior art", "citation", "literature", "cited", "academic"]):
            self._enrich_with_live_citations(matched_records, clean_query)

        # 5. Generate official portal links
        official_portals = generate_official_portal_links(clean_query)

        return PatentSearchResult(
            query=clean_query,
            jurisdiction=jurisdiction,
            total_found=len(matched_records),
            records=matched_records[:max_results],
            official_portals=official_portals,
        )

    def _extract_patent_number(self, text: str) -> Optional[str]:
        """Detect patent publication numbers like US12014816B2, IN182285, WO2023219526, etc."""
        patterns = [
            r'\b(US\d{7,8}[A-Z\d]*)\b',
            r'\b(IN\d{5,7}[A-Z\d]*)\b',
            r'\b(WO\d{4}\d{6}[A-Z\d]*)\b',
            r'\b(EP\d{7}[A-Z\d]*)\b',
            r'\b(AU\d{10}[A-Z\d]*)\b',
            r'\b(\d{3,4}/[A-Z]{3,4}/\d{4})\b',  # Indian application format e.g. 2539/DEL/2010
        ]
        for p in patterns:
            m = re.search(p, text, re.IGNORECASE)
            if m:
                return m.group(1).upper()
        return None

    def _extract_inventor(self, text: str) -> Optional[str]:
        """Detect inventor queries like 'invented by Benny Antony' or 'inventor: ...'"""
        m = re.search(r'(?:invented by|inventor:?)\s+([A-Za-z\s\.]+?)(?:\s+in|\s+for|\s+on|\?|$)', text, re.IGNORECASE)
        if m:
            return m.group(1).strip()
        return None

    def _extract_applicant(self, text: str) -> Optional[str]:
        """Detect applicant queries like 'filed by Google' or 'patents by IBM'"""
        m = re.search(r'(?:filed by|patents? by|applicant:?|company:?)\s+([A-Za-z\s\.]+?)(?:\s+in|\s+for|\s+on|\?|$)', text, re.IGNORECASE)
        if m:
            return m.group(1).strip()
        return None

    def _search_europepmc_patents(self, query: str, max_results: int = 2) -> List[PatentRecord]:
        """
        Query the live EMBL-EBI EuropePMC Patent index (SRC:PAT) for real EPO/WIPO/USPTO patent records.
        Never fabricates missing fields (e.g. filing_date/applicant absent from EuropePMC summary).
        """
        if max_results <= 0:
            return []

        stopwords = {
            "the", "and", "for", "with", "that", "this", "from", "what", "who", "when",
            "where", "which", "how", "can", "are", "was", "were", "will", "about",
            "find", "search", "recent", "latest", "related", "tell", "give", "show",
            "patent", "patents", "patented", "application", "record", "records",
            "india", "indian", "law", "act", "under", "section", "rules", "status",
            "filed", "granted", "active", "expire", "expiry", "expiration", "owner",
        }
        tokens = [
            re.sub(r'[^A-Za-z0-9\-]', '', t)
            for t in query.split()
        ]
        keywords = [t for t in tokens if t and t.lower() not in stopwords and (len(t) > 2 or t.lower() == "ai")]
        if not keywords:
            return []

        epmc_query = "SRC:PAT AND (" + " AND ".join(keywords[:4]) + ")"
        try:
            url = "https://www.ebi.ac.uk/europepmc/webservices/rest/search"
            params = {
                "query": epmc_query,
                "resultType": "core",
                "format": "json",
                "pageSize": min(max_results, 3),
            }
            r = requests.get(url, params=params, timeout=4)
            if r.status_code != 200:
                return []

            results = r.json().get("resultList", {}).get("result", [])
            records: List[PatentRecord] = []
            for item in results:
                pub_no = (item.get("id") or "").strip()
                title = (item.get("title") or "").strip()
                if not pub_no or not title:
                    continue

                p_details = item.get("patentDetails") or {}
                type_code = p_details.get("typeCode", "")
                full_pub_no = f"{pub_no}{type_code}" if type_code and not pub_no.endswith(type_code) else pub_no
                country_code = p_details.get("countryCode", pub_no[:2] if len(pub_no) >= 2 else "EP")
                country_name = p_details.get("country", country_code)
                type_desc = p_details.get("typeDescription", "Published Patent Document")

                authors_raw = item.get("authorList", {}).get("author", [])
                inventors = [a.get("fullName", "").strip() for a in authors_raw if a.get("fullName")]
                if not inventors and item.get("authorString"):
                    inventors = [s.strip().rstrip(".") for s in item["authorString"].split(",") if s.strip()]

                classifiers = p_details.get("classifierList", {}).get("classifier", [])
                ipc_codes = [c.get("classification", "") for c in classifiers if c.get("classification")]
                classification = ", ".join(ipc_codes[:4]) if ipc_codes else None

                abstract = (item.get("abstractText") or "").strip() or "Abstract not available in EuropePMC summary record."
                pub_date = item.get("firstPublicationDate") or item.get("pubYear")

                full_urls = item.get("fullTextUrlList", {}).get("fullTextUrl", [])
                direct_link = next((u.get("url") for u in full_urls if u.get("url")), None)
                if not direct_link:
                    direct_link = generate_direct_patent_link(full_pub_no)

                portals = generate_official_portal_links(title, full_pub_no)
                records.append(PatentRecord(
                    title=title,
                    patent_number=full_pub_no if type_code.startswith("B") else None,
                    application_number=None,
                    publication_number=full_pub_no,
                    inventors=inventors,
                    applicant="Not available in retrieved EuropePMC record (check Espacenet/InPASS)",
                    current_patentee=None,
                    ownership_status_note=(
                        "Applicant and current ownership details were not included in the EuropePMC abstract index; "
                        "verify directly on the official EPO Espacenet or national register."
                    ),
                    jurisdiction=f"{country_name} ({country_code})",
                    country_code=country_code,
                    filing_date=None,
                    priority_date=None,
                    publication_date=pub_date,
                    grant_date=pub_date if type_code.startswith("B") else None,
                    status=type_desc,
                    classification=classification,
                    relevant_legal_provisions=[],
                    abstract=abstract,
                    explanation="Live patent record retrieved via EMBL-EBI EuropePMC Patent Index (SRC:PAT).",
                    claims_overview="Full claims text not included in EuropePMC summary; inspect the official Espacenet document link.",
                    citations=[],
                    citations_available=False,
                    estimated_expiration_date=None,
                    expiry_disclaimer="Filing date not available in the EuropePMC summary record; expiration date could not be calculated. Verify on the official register.",
                    official_record_link=direct_link,
                    inpass_search_link=portals["IP India InPASS (Public Search)"],
                    patentscope_search_link=portals["WIPO PATENTSCOPE"],
                    espacenet_search_link=portals["EPO Espacenet"],
                    additional_links={"EuropePMC Patent Record": f"https://europepmc.org/article/PAT/{pub_no}"},
                ))
            return records
        except Exception as e:
            logger.warning(f"EuropePMC live patent lookup failed/timed out: {e}")
            return []

    def _enrich_with_live_citations(self, records: List[PatentRecord], query: str):
        """Enrich records with verified scholarly prior art from OpenAlex API."""
        try:
            encoded = urllib.parse.quote_plus(query[:60])
            url = f"https://api.openalex.org/works?search={encoded}&per_page=2"
            headers = {"User-Agent": "IP-SAKTI-Sahayak/1.0 (mailto:support@ipsakti.gov.in)"}
            r = requests.get(url, headers=headers, timeout=5)
            if r.status_code == 200:
                results = r.json().get("results", [])
                for rec in records:
                    for item in results:
                        title = item.get("title")
                        doi = item.get("doi") or item.get("id")
                        pub_year = str(item.get("publication_year", ""))
                        authors = [a.get("author", {}).get("display_name", "") for a in item.get("authorships", [])[:2]]
                        if title and not any(c.title == title for c in rec.citations):
                            rec.citations.append(
                                PatentCitation(
                                    title=title,
                                    publication_number=doi,
                                    inventor_or_author=", ".join([a for a in authors if a]) or "Scholarly Literature",
                                    date=pub_year,
                                    relationship="Non-patent prior-art literature retrieved via OpenAlex",
                                    source_url=doi
                                )
                            )
        except Exception as e:
            logger.warning(f"Live literature citation lookup failed: {e}")

    def format_for_llm_context(self, search_result: PatentSearchResult) -> str:
        """
        Format search result into an authoritative context block for Gemini.
        Adheres strictly to Phase 12 format.
        """
        if not search_result.records:
            portals = search_result.official_portals
            return (
                "NO VERIFIED DIRECT PATENT RECORD MATCHED IN LOCAL REPOSITORY.\n"
                "In compliance with anti-hallucination rules, DO NOT invent patent numbers, inventors, or grant dates.\n"
                "Instruct the user that they can search the official registers directly:\n"
                f"- IP India InPASS: {portals.get('IP India InPASS (Public Search)', 'https://iprsearch.ipindia.gov.in/publicsearch')}\n"
                f"- WIPO PATENTSCOPE: {portals.get('WIPO PATENTSCOPE', 'https://patentscope.wipo.int')}\n"
                f"- EPO Espacenet: {portals.get('EPO Espacenet', 'https://worldwide.espacenet.com')}\n"
            )

        context_blocks = []
        for i, rec in enumerate(search_result.records, 1):
            cites_str = ""
            if rec.citations_available and rec.citations:
                cites_str = "\n".join([
                    f"    * {c.title} ({c.publication_number or 'N/A'}) — {c.relationship} [{c.source_url or ''}]"
                    for c in rec.citations
                ])
            else:
                cites_str = "    * Patent citation references were not available in the source records retrieved."

            block = f"""--- PATENT RECORD {i}: {rec.title} ---
- Title: {rec.title}
- Patent Number: {rec.patent_number or 'Not granted / Pending application'}
- Application Number: {rec.application_number or 'Not available in retrieved record'}
- Publication Number: {rec.publication_number}
- Inventor(s): {', '.join(rec.inventors) if rec.inventors else 'Not specified in retrieved record'}
- Applicant: {rec.applicant}
- Current Patentee/Owner: {rec.current_patentee or 'Original applicant listed in the patent record; current ownership could not be independently verified from the retrieved record.'}
- Jurisdiction / Country: {rec.jurisdiction}
- Filing Date: {rec.filing_date or 'Not confirmed in record'}
- Priority Date: {rec.priority_date or 'Not confirmed in record'}
- Publication Date: {rec.publication_date or 'Not confirmed in record'}
- Grant Date: {rec.grant_date or 'Not granted (Pending application)'}
- Legal Status: {rec.status}
- Classification: {rec.classification or 'Not available in retrieved record'}
- Relevant Statutory Provisions: {', '.join(rec.relevant_legal_provisions) if rec.relevant_legal_provisions else 'Standard patentability criteria under Patents Act 1970'}
- Estimated Expiration: {rec.estimated_expiration_date or 'Filing date not confirmed; expiration date could not be calculated.'}
  * Expiry Rule: {rec.expiry_disclaimer}
- Abstract: {rec.abstract}
- Technical Explanation: {rec.explanation or 'Refer to abstract and claims.'}
- Claims Overview: {rec.claims_overview or 'Claims direct to the specific compositions and processes detailed in the abstract.'}
- Citations / Prior Art:
{cites_str}
- Official Direct Link: {rec.official_record_link}
- Official Search Verification:
  * IP India InPASS: {rec.inpass_search_link}
  * WIPO PATENTSCOPE: {rec.patentscope_search_link}
  * EPO Espacenet: {rec.espacenet_search_link}
"""
            context_blocks.append(block)

        return "\n\n".join(context_blocks)
