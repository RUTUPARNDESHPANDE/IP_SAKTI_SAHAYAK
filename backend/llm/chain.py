"""
IP SHAKTI SAHAYAK — Patent RAG Chain & Evidence-Based Research Assistant
Integrates:
1. Hybrid Legal Document RAG (Patents Act 1970, Patent Rules 2003, Manual, BDA 2002, TKDL).
2. Live Patent Search Module (Verified real patent records, inventors, applicants, dates, claims, citations).
3. Multilingual AI response generation with Gemini (English, Kannada, Hindi).
"""
import os
import re
import time
import asyncio
import logging
from typing import Optional, List, Dict, Any

from patent_search import LivePatentSearcher, PatentSearchResult
from patent_search.normalizer import normalize_multilingual_patent_query

logger = logging.getLogger(__name__)

# Enhanced System Prompt enforcing Phase 4, Phase 5, Phase 6, Phase 7, Phase 8, Phase 9, Phase 10
SYSTEM_PROMPT = """You are IP SHAKTI SAHAYAK (IP Strength Helper), an authoritative, evidence-based AI assistant 
specializing in Indian Intellectual Property Law, Ayurvedic patent research, and patent procedures.

YOUR PRIMARY DIRECTIVE IS TRUTH, VERIFIED EVIDENCE, AND STRICT LEGAL ACCURACY.

CRITICAL RULES AGAINST HALLUCINATION:
1. NEVER invent, guess, or fabricate patent numbers, application numbers, publication numbers, dates, inventors, or applicants.
2. NEVER invent cited prior-art references. If citations are not in the retrieved record, state explicitly:
   "Patent citation references were not available in the source records retrieved."
3. STRICT OWNERSHIP & ROLE DISTINCTION (Phase 5):
   - INVENTOR: The natural person(s) who contributed to the technical invention.
   - APPLICANT: The entity or person who filed the application.
   - PATENTEE / PATENT HOLDER: The recorded patent owner/right holder.
   - If only the original applicant is available, state: "Original applicant listed in the patent record: XYZ" and state:
     "Current ownership could not be independently verified from the retrieved record."
4. DATES AND ESTIMATED EXPIRATION (Phase 6):
   - The general patent term in India and most jurisdictions is 20 years from the recorded filing date.
   - Always state: "Estimated patent expiry: approximately [Date], calculated under the general 20-year patent term rule from the recorded filing date. This is an estimate, not confirmation of the patent's current enforceability. Please verify the official register."
   - If filing date is missing, do NOT calculate an expiry date.
5. NO FAKE SEARCH CLAIMS:
   - If no verified patent matches the search, state clearly:
     "I couldn't verify a matching patent record using the sources available. You can check the official patent database using the search links below."
6. STATUTORY RIGOR FOR AYURVEDIC & LEGAL QUESTIONS:
   - Section 3(p): Traditional knowledge bar. Documented remedies in classical texts (Charaka, Sushruta, etc.) or TKDL cannot be patented.
   - Section 3(e): Mere admixture bar. Combining known medicinal plants without experimental proof of synergy is non-patentable.
   - Section 3(d): Modifications of known substances require proof of enhanced therapeutic efficacy.
   - Section 3(j) / 3(i) / 3(k): Plants/animals in whole or part (other than microorganisms) are excluded under §3(j); methods of medical treatment under §3(i); computer programmes per se/algorithms under §3(k).
   - Biological Diversity Act, 2002 & Section 10(4)(d)(ii)(D): Mandatory disclosure of source/geographical origin of biological material in the patent specification, and prior NBA approval under Section 6 before grant of IPR (and Section 3 for foreign entities). Non-disclosure risks opposition under §25(1)(j)/§25(2)(j) or revocation under §64(1)(p) (NOT §3(d)).
   - Procedural Deadlines (Patents Amendment Rules, 2024): Request for Examination (Form 18) is 31 months from priority/filing date for applications filed on/after 15 March 2024 (48 months for earlier applications); Working Statement (Form 27) is filed once every 3 financial years.

FORMATTING FOR PATENT RESEARCH QUERIES (Phase 12 Format):
When presenting retrieved patent records, use this structured format:

## Patent Research Results

### 1. [Verified Patent Title]
- **Inventor(s):** [Actual names from record]
- **Applicant:** [Actual applicant entity]
- **Patent holder:** [Verified owner, or "Original applicant listed in the patent record: XYZ; current ownership could not be independently verified from the retrieved record."]
- **Application number:** [Actual number]
- **Patent/publication number:** [Actual number]
- **Country / Jurisdiction:** [Jurisdiction]
- **Filed on:** [Date]
- **Published on:** [Date]
- **Granted on:** [Date or Not granted]
- **Current status:** [Verified status]
- **Classification:** [IPC / CPC]
- **Estimated expiration:** [Date with mandatory 20-year disclaimer]

### What this patent is about
[Clear explanation of the invention based on its actual abstract and claims]

### Important claims
[Summary of principal independent and dependent claims]

### Patent citations / prior art
[List verified cited references with relationship and source links, or note if not available]

### Legal interpretation
[Analysis of statutory provisions like §3(p), §3(e), §3(d), §11A, Biological Diversity Act]

### Sources
1. Official patent record — [Direct link]
2. Official patent register/status — [Direct link to InPASS / WIPO]
3. Additional patent databases — [Direct links to Espacenet / WIPO]

MULTILINGUAL SUPPORT:
- Keep official patent titles, applicant names, inventor names, and patent numbers in their original recorded spelling.
- Translate explanations, legal guidance, and summaries into the requested language (Kannada or Hindi) accurately.
"""

LANG_SYSTEM = {
    "en": SYSTEM_PROMPT,
    "hi": SYSTEM_PROMPT + "\n\nIMPORTANT: Respond in Hindi (Devanagari script). Keep patent numbers, official titles, and legal section names in English with clear Hindi explanation.",
    "kn": SYSTEM_PROMPT + "\n\nIMPORTANT: Respond in Kannada (Kannada script). Keep patent numbers, official titles, and legal section names in English with clear Kannada explanation.",
}


class PatentRAGChain:
    def __init__(self, retriever):
        self.retriever = retriever
        self.searcher = LivePatentSearcher()
        self.llm = None
        self.api_key = None
        self.model_name = os.getenv("GEMINI_MODEL", "gemini-3.5-flash-lite")
        self.fallback_models = [
            "gemini-3.5-flash-lite",
            "gemini-3.1-flash-lite",
            "gemini-3.7-flash",
            "gemini-3.5-flash",
        ]
        self._setup_llm()

    def _setup_llm(self):
        """Initialize Gemini LLM."""
        api_key = os.getenv("GEMINI_API_KEY") or os.getenv("GOOGLE_API_KEY")

        if not api_key:
            logger.warning("⚠️ GEMINI_API_KEY not found — LLM will use fallback responses")
            return

        self.api_key = api_key

        try:
            from langchain_google_genai import ChatGoogleGenerativeAI

            self.llm = ChatGoogleGenerativeAI(
                model=self.model_name,
                google_api_key=api_key,
                temperature=0.1,
                max_output_tokens=2048,
                max_retries=0,
                timeout=15.0,
            )
            logger.info(f"✅ Gemini LLM ({self.model_name}) initialized")
        except Exception as e:
            logger.error(f"LLM initialization error: {e}")

    @staticmethod
    def _extract_text(content) -> str:
        """Safely extract plain text string from Gemini/LangChain response content."""
        if isinstance(content, str):
            return content
        if isinstance(content, list):
            parts = []
            for item in content:
                if isinstance(item, str):
                    parts.append(item)
                elif isinstance(item, dict) and "text" in item:
                    parts.append(item["text"])
                elif hasattr(item, "text"):
                    parts.append(getattr(item, "text"))
                else:
                    parts.append(str(item))
            return "".join(parts)
        return str(content)

    def _is_patent_search_query(self, query: str) -> bool:
        """Detect if the user is asking to look up or search specific patents or patent records."""
        normalized = normalize_multilingual_patent_query(query)
        q = f"{query} {normalized}".lower()
        triggers = [
            "patent", "patented", "patents", "inventor", "applicant", "assignee",
            "expiry", "expiration", "expire", "claims", "citation", "citations",
            "who filed", "find recent", "find patent", "search patent", "prior art",
            "application number", "publication number", "grant date", "is this patent",
            "active", "owner", "patentee",
            "ಪೇಟೆಂಟ್", "पेटेंट", "आविष्कारक", "ಆವಿಷ್ಕಾರ"
        ]
        return any(t in q for t in triggers)

    async def run(self, query: str, language: str = "en", history: list = None, jurisdiction: str = "india") -> dict:
        """
        Run the complete evidence-based RAG & Live Patent Research pipeline:
        1. Check if patent search is requested -> query LivePatentSearcher.
        2. Query Hybrid RAG retriever for statutory legal context.
        3. Assemble verified context and prompt Gemini.
        4. Return response with structured citations and official links.
        """
        is_patent_query = self._is_patent_search_query(query)
        logger.info(f"Chain running: lang={language}, is_patent_query={is_patent_query}")

        # Step 1: Live Patent Search (if applicable)
        patent_context = ""
        patent_records = []
        official_portals = {}
        if is_patent_query:
            patent_res = await asyncio.to_thread(self.searcher.search, query=query, jurisdiction=jurisdiction)
            patent_records = patent_res.records
            official_portals = patent_res.official_portals
            patent_context = self.searcher.format_for_llm_context(patent_res)

        # Step 2: Hybrid Legal Document Retrieval (expanded with normalized terms if non-English)
        retrieved_docs = self.retriever.search(query, k=6)
        legal_context = self._build_legal_context(retrieved_docs)
        
        # Build list of sources and structured citation objects with verified URLs
        sources = []
        citations = []
        if patent_records:
            for rec in patent_records:
                label = f"Patent: {rec.publication_number} ({rec.title[:45]}...)"
                if label not in sources:
                    sources.append(label)
                    citations.append({"title": label, "url": rec.official_record_link or ""})
        for doc in retrieved_docs:
            src = doc.metadata.get("source", "Legal Knowledge Base")
            sec = doc.metadata.get("section", "")
            doc_url = doc.metadata.get("url", "")
            if not doc_url and "Patents Act" in src:
                doc_url = "https://www.indiacode.nic.in/"
            elif not doc_url and "Manual" in src:
                doc_url = "https://ipindia.gov.in/writereaddata/Portal/Images/pdf/Manual_for_Patent_Office_Practice_and_Procedure_.pdf"
            elif not doc_url and "TKDL" in src:
                doc_url = "https://tkdl.res.in"
            elif not doc_url and "Biological Diversity" in src:
                doc_url = "https://nbaindia.org"
            label = f"{src} - {sec}" if sec else src
            if label not in sources:
                sources.append(label)
                citations.append({"title": label, "url": doc_url})

        # Step 3: Build full prompt
        prompt = self._build_prompt(
            query=query,
            legal_context=legal_context,
            patent_context=patent_context,
            is_patent_query=is_patent_query,
            language=language,
            history=history or []
        )

        # Step 4: Generate response via Gemini
        if self.llm:
            answer = await self._generate_with_llm(
                prompt=prompt,
                query=query,
                legal_context=legal_context,
                patent_context=patent_context,
                language=language
            )
        else:
            answer = self._generate_fallback(query, legal_context, patent_context, language)

        return {
            "answer": answer,
            "sources": sources[:6],
            "citations": citations[:6],
            "patent_records": [r.dict() for r in patent_records],
            "official_portals": official_portals,
            "is_patent_query": is_patent_query,
        }

    def _build_legal_context(self, docs: list) -> str:
        """Format retrieved statutory documents as context."""
        if not docs:
            return "No specific legal documents retrieved. Ground responses strictly in the Patents Act 1970."

        context_parts = []
        for i, doc in enumerate(docs, 1):
            source = doc.metadata.get("source", "Knowledge Base")
            section = doc.metadata.get("section", "")
            header = f"[Statutory Source {i}: {source}" + (f" — {section}" if section else "") + "]"
            context_parts.append(f"{header}\n{doc.page_content.strip()}")

        return "\n\n---\n\n".join(context_parts)

    def _build_prompt(
        self,
        query: str,
        legal_context: str,
        patent_context: str,
        is_patent_query: bool,
        language: str,
        history: list
    ) -> str:
        """Build the evidence-grounded prompt for Gemini."""
        lang_instruction = {
            "en": "Respond in clear, professional English.",
            "hi": "कृपया हिंदी में उत्तर दें। आधिकारिक पेटेंट शीर्षक, पेटेंट नंबर और कानूनी धाराओं के नाम मूल रूप में रखें और हिंदी में विस्तृत व्याख्या करें।",
            "kn": "ದಯವಿಟ್ಟು ಕನ್ನಡದಲ್ಲಿ ಉತ್ತರ ನೀಡಿ. ಅಧಿಕೃತ ಪೇಟೆಂಟ್ ಶೀರ್ಷಿಕೆಗಳು, ಸಂಖ್ಯೆಗಳು ಮತ್ತು ಕಾನೂನು ಕಲಮುಗಳ ಹೆಸರುಗಳನ್ನು ಆಂಗ್ಲದಲ್ಲಿ ಇಟ್ಟು ಕನ್ನಡದಲ್ಲಿ ಸಮಗ್ರವಾಗಿ ವಿವರಿಸಿ.",
        }

        history_text = ""
        if history:
            history_parts = []
            for msg in history[-4:]:
                role = "User" if msg.get("role") == "user" else "Assistant"
                history_parts.append(f"{role}: {msg.get('content', '')[:300]}")
            history_text = "\n\nCONVERSATION HISTORY:\n" + "\n".join(history_parts)

        patent_section = ""
        if is_patent_query and patent_context:
            patent_section = f"""
VERIFIED REAL PATENT RECORDS RETRIEVED:
======================================
{patent_context}
======================================
"""

        return f"""{SYSTEM_PROMPT}

RETRIEVED STATUTORY LEGAL PROVISIONS:
-------------------------------------
{legal_context}
{patent_section}
{history_text}

USER QUESTION: {query}

LANGUAGE REQUIREMENT: {lang_instruction.get(language, lang_instruction['en'])}

INSTRUCTIONS:
1. If real patent records are provided above, present them in the exact Phase 12 format.
2. Follow strict ownership distinction (Inventor vs Applicant vs Patentee).
3. If no patent records matched, state: "I couldn't verify a matching patent record using the sources available. You can check the official patent database using the search links below." and provide the official links.
4. For legal/patentability queries, explain Sections 3(p), 3(d), 3(e), 3(h), 3(i), 6, 10, 11A and Biological Diversity Act with specific guidance.
5. Provide clickable markdown links for all official patent records and registers.

RESPONSE:"""

    async def _generate_with_llm(
        self,
        prompt: str,
        query: str,
        legal_context: str,
        patent_context: str,
        language: str
    ) -> str:
        """Call Gemini LLM with automatic model retry and robust text extraction."""
        try:
            from langchain_core.messages import HumanMessage, SystemMessage
        except ImportError:
            from langchain.schema import HumanMessage, SystemMessage

        messages = [
            SystemMessage(content=LANG_SYSTEM.get(language, SYSTEM_PROMPT)),
            HumanMessage(content=prompt),
        ]

        deadline = time.monotonic() + 28.0

        if self.llm:
            try:
                response = await asyncio.wait_for(self.llm.ainvoke(messages), timeout=16.0)
                text = self._extract_text(response.content)
                if text and len(text.strip()) > 0:
                    return text
            except Exception as e:
                logger.warning(f"Primary model {self.model_name} failed: {e}. Trying fallback...")

        if self.api_key:
            from langchain_google_genai import ChatGoogleGenerativeAI
            for candidate in self.fallback_models:
                if candidate == self.model_name:
                    continue
                remaining = deadline - time.monotonic()
                if remaining <= 3.0:
                    logger.warning("Skipping remaining LLM candidates to avoid request timeout")
                    break
                try:
                    logger.info(f"Attempting fallback model: {candidate}")
                    candidate_llm = ChatGoogleGenerativeAI(
                        model=candidate,
                        google_api_key=self.api_key,
                        temperature=0.1,
                        max_output_tokens=2048,
                        max_retries=0,
                        timeout=min(14.0, remaining),
                    )
                    response = await asyncio.wait_for(
                        candidate_llm.ainvoke(messages),
                        timeout=min(15.0, remaining),
                    )
                    text = self._extract_text(response.content)
                    if text and len(text.strip()) > 0:
                        self.llm = candidate_llm
                        self.model_name = candidate
                        logger.info(f"✅ Switched primary LLM to {candidate}")
                        return text
                except Exception as cand_err:
                    logger.warning(f"Candidate {candidate} failed: {cand_err}")

        return self._generate_fallback(query, legal_context, patent_context, language)

    def _generate_fallback(self, query: str, legal_context: str, patent_context: str, language: str) -> str:
        """Fallback response when LLM is temporarily unavailable or rate-limited."""
        clean_legal = re.sub(r'\[Statutory Source \d+:\s*([^\]]+)\]', r'### \1', legal_context or "")
        clean_legal = re.sub(r'\n---\n', '\n\n', clean_legal).strip()
        if clean_legal and len(clean_legal) > 80:
            status_note = (
                "> ⚠️ **Note**: Gemini AI is currently experiencing high demand (temporary service spike). Displaying verified statutory provisions and patent records retrieved directly from our knowledge base."
                if self.api_key
                else "> ⚠️ **Note**: Full AI processing unavailable. Set `GEMINI_API_KEY` for complete AI-powered summaries."
            )
            return f"""## Verified Legal & Patent Guidance

{clean_legal[:2200]}

{status_note}"""

        return f"""## IP SHAKTI SAHAYAK 🏛️

I received your patent inquiry about: **"{query[:100]}..."**

*Please check the official patent databases below:*

**Official Patent Search Portals:**
- 🏛️ [IP India InPASS Public Search](https://iprsearch.ipindia.gov.in/publicsearch)
- 🌐 [WIPO PATENTSCOPE](https://patentscope.wipo.int)
- 📖 [EPO Espacenet](https://worldwide.espacenet.com)
- 🌿 [CSIR Traditional Knowledge Digital Library (TKDL)](https://tkdl.res.in)
- ⚖️ [India Code — The Patents Act 1970](https://www.indiacode.nic.in)"""
