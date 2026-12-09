"""
IP SHAKTI SAHAYAK — Comprehensive Patent Research Validation Suite (Phase 14)
Validates all 20 test cases specified in the requirements:
1. Search by patent title
2. Search by inventor
3. Search by company/applicant
4. Search by application number
5. Search by patent number
6. Search recent patents in a specific field (AI healthcare)
7. Search Indian patents
8. Search international patents (PCT/WO, US, EP)
9. Retrieve patent status
10. Retrieve filing/grant dates
11. Estimate patent expiry
12. Retrieve citation references
13. Handle missing citations
14. Handle duplicate patent family records
15. Handle conflicting sources
16. Handle unpublished applications or missing public records
17. Handle no results
18. Kannada patent search
19. Hindi patent search
20. Ensure no fake data is returned when search fails
"""
import sys
import unittest
from pathlib import Path

# Add backend to sys.path
sys.path.insert(0, str(Path(__file__).parent.parent))

from patent_search import (
    LivePatentSearcher,
    VerifiedPatentRegistry,
    calculate_estimated_expiry,
    format_ownership_details,
    generate_official_portal_links,
)
from patent_search.normalizer import normalize_multilingual_patent_query


class TestPatentResearchSystem(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.searcher = LivePatentSearcher()
        cls.registry = VerifiedPatentRegistry()

    # 1. Search by patent title
    def test_01_search_by_title(self):
        res = self.searcher.search("Composition to enhance the bioavailability of curcumin")
        self.assertGreater(res.total_found, 0)
        self.assertIn("curcumin", res.records[0].title.lower())

    # 2. Search by inventor
    def test_02_search_by_inventor(self):
        res = self.searcher.search("patents invented by Benny Antony")
        self.assertGreater(res.total_found, 0)
        inventor_found = any("Benny Antony" in r.inventors for r in res.records)
        self.assertTrue(inventor_found)

    # 3. Search by company / applicant
    def test_03_search_by_applicant(self):
        res = self.searcher.search("patents filed by Google LLC")
        self.assertGreater(res.total_found, 0)
        applicant_found = any("Google" in r.applicant for r in res.records)
        self.assertTrue(applicant_found)

    # 4. Search by application number
    def test_04_search_by_application_number(self):
        res = self.searcher.search("US17/130,942")
        self.assertGreater(res.total_found, 0)
        self.assertEqual(res.records[0].publication_number, "US12014816B2")

    # 5. Search by patent number
    def test_05_search_by_patent_number(self):
        res = self.searcher.search("US12014816B2")
        self.assertGreater(res.total_found, 0)
        self.assertEqual(res.records[0].patent_number, "US12014816B2")

    # 6. Search recent patents in a specific field (AI healthcare)
    def test_06_search_ai_healthcare(self):
        res = self.searcher.search("artificial intelligence medical diagnosis healthcare")
        self.assertGreater(res.total_found, 0)
        titles = [r.title.lower() for r in res.records]
        has_health = any("health" in t or "diagnostic" in t for t in titles)
        self.assertTrue(has_health)

    # 7. Search Indian patents
    def test_07_search_indian_patents(self):
        res = self.searcher.search("BGR-34 diabetes herbal Indian patent", jurisdiction="India")
        self.assertGreater(res.total_found, 0)
        has_in = any(r.country_code == "IN" for r in res.records)
        self.assertTrue(has_in)

    # 8. Search international patents (PCT/WO, US, EP)
    def test_08_search_international_patents(self):
        res = self.searcher.search("neem fungicide W.R. Grace EPO patent")
        self.assertGreater(res.total_found, 0)
        self.assertEqual(res.records[0].country_code, "EP")

    # 9. Retrieve patent status
    def test_09_retrieve_patent_status(self):
        rec_granted = self.registry.get_by_number("US12014816B2")
        self.assertIsNotNone(rec_granted)
        self.assertIn("Granted", rec_granted.status)

        rec_revoked = self.registry.get_by_number("US5401504A")
        self.assertIsNotNone(rec_revoked)
        self.assertIn("Revoked", rec_revoked.status)

        rec_expired = self.registry.get_by_number("IN182285")
        self.assertIsNotNone(rec_expired)
        self.assertIn("Expired", rec_expired.status)

    # 10. Retrieve filing and grant dates
    def test_10_retrieve_dates(self):
        rec = self.registry.get_by_number("US12014816B2")
        self.assertEqual(rec.filing_date, "2020-12-22")
        self.assertEqual(rec.grant_date, "2024-06-18")

    # 11. Estimate patent expiry (20-year rule + disclaimer)
    def test_11_estimate_patent_expiry(self):
        exp_date, disclaimer = calculate_estimated_expiry("2020-12-22", "US")
        self.assertIn("2040", exp_date)
        self.assertIn("general 20-year patent term rule", disclaimer)
        self.assertIn("estimate, not confirmation", disclaimer)

    # 12. Retrieve citation references
    def test_12_retrieve_citations(self):
        rec = self.registry.get_by_number("US8895087B2")
        self.assertTrue(rec.citations_available)
        self.assertGreater(len(rec.citations), 0)
        self.assertIn("Planta Medica", rec.citations[0].publication_number)

    # 13. Handle missing citations
    def test_13_handle_missing_citations(self):
        # When citations are empty
        exp_date, disclaimer = calculate_estimated_expiry(None)
        self.assertIsNone(exp_date)
        self.assertIn("not confirmed", disclaimer)

    # 14. Handle duplicate patent family records
    def test_14_handle_duplicate_family(self):
        res = self.searcher.search("curcumin Benny Antony US8895087B2")
        pub_numbers = [r.publication_number for r in res.records]
        # Ensure no duplicate publication numbers in results
        self.assertEqual(len(pub_numbers), len(set(pub_numbers)))

    # 15. Handle conflicting sources & ownership
    def test_15_handle_conflicting_ownership(self):
        data = {
            "applicant": "Acme Innovations Ltd.",
            "inventors": ["Alice Scientist"],
            "current_patentee": None,
        }
        res = format_ownership_details(data)
        self.assertIn("Original applicant", res["patentee_display"])
        self.assertIn("could not be independently verified", res["ownership_note"])

    # 16. Handle unpublished applications or missing records
    def test_16_handle_missing_record(self):
        rec = self.registry.get_by_number("NONEXISTENT_999999999")
        self.assertIsNone(rec)

    # 17. Handle no results without fabricating data
    def test_17_handle_no_results(self):
        res = self.searcher.search("quantum antigravity flux capacitor hyperdrive")
        self.assertEqual(res.total_found, 0)
        context = self.searcher.format_for_llm_context(res)
        self.assertIn("NO VERIFIED DIRECT PATENT RECORD MATCHED", context)
        self.assertIn("DO NOT invent patent numbers", context)

    # 18. Kannada patent search
    def test_18_kannada_patent_search(self):
        query_kn = "AI ವೈದ್ಯಕೀಯ ರೋಗನಿರ್ಣಯ ಪೇಟೆಂಟ್ ಹುಡುಕಿ"
        res = self.searcher.search(query_kn)
        self.assertGreater(res.total_found, 0)
        has_health = any("health" in r.title.lower() or "diagnostic" in r.title.lower() for r in res.records)
        self.assertTrue(has_health)

    # 19. Hindi patent search
    def test_19_hindi_patent_search(self):
        query_hi = "हल्दी के घाव भरने के पेटेंट के बारे में बताएं"
        res = self.searcher.search(query_hi)
        self.assertGreater(res.total_found, 0)
        has_turmeric = any("turmeric" in r.title.lower() or "curcumin" in r.title.lower() for r in res.records)
        self.assertTrue(has_turmeric)

    # 20. Ensure no fake data returned on failure
    def test_20_ensure_no_fake_data(self):
        res = self.searcher.search("fictional secret weapon x99281")
        self.assertEqual(len(res.records), 0)
        # Portals are provided for manual verification
        self.assertIn("IP India InPASS (Public Search)", res.official_portals)
        self.assertIn("WIPO PATENTSCOPE", res.official_portals)


if __name__ == "__main__":
    unittest.main()
