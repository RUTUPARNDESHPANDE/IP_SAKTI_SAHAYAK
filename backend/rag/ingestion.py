"""
IP SHAKTI SAHAYAK — RAG Document Ingestion Pipeline
Downloads and processes patent documents from official sources.
"""
import os
import re
import json
import hashlib
import logging
import asyncio
from pathlib import Path
from typing import Optional

import requests
import pymupdf as fitz  # PyMuPDF
from bs4 import BeautifulSoup
from html2text import HTML2Text
from tqdm import tqdm
try:
    from langchain_text_splitters import RecursiveCharacterTextSplitter
except ImportError:
    from langchain.text_splitter import RecursiveCharacterTextSplitter

try:
    from langchain_core.documents import Document
except ImportError:
    from langchain.schema import Document

logger = logging.getLogger(__name__)

# ── Directories ──────────────────────────────────────────────
BASE_DIR      = Path(__file__).parent.parent
RAW_DIR       = BASE_DIR / "data" / "raw"
PROCESSED_DIR = BASE_DIR / "data" / "processed"
RAW_DIR.mkdir(parents=True, exist_ok=True)
PROCESSED_DIR.mkdir(parents=True, exist_ok=True)

# ── Official Source URLs ─────────────────────────────────────
SOURCES = {
    "patents_act_manual": {
        "url": "https://www.ipindia.gov.in/frontend/pdf/patents/Manual_for_Patent_Office_Practice_and_Procedure_.pdf",
        "type": "pdf",
        "category": "Patent Office Manual",
        "section_prefix": "Manual",
    },
    "patents_act_text": {
        "url": "https://ipindia.gov.in/pages/patents/publications/acts",
        "type": "html",
        "category": "Patents Act 1970",
        "section_prefix": "Act",
    },
    "bio_diversity_act": {
        "url": "https://www.indiacode.nic.in/bitstream/123456789/2046/4/a2003-18.pdf",
        "type": "pdf",
        "category": "Biological Diversity Act 2002",
        "section_prefix": "BDA",
    },
}

# ── Embedded knowledge base (key sections) ──────────────────
EMBEDDED_KNOWLEDGE = [
    {
        "id": "patents_act_overview",
        "content": """The Patents Act, 1970 is the primary legislation governing patent law in India. 
        It was enacted to amend and consolidate the law relating to patents. 
        The Act provides for the grant of patents for inventions and to regulate the administration of patents in India.
        
        Key objectives:
        1. Encourage inventions by granting exclusive rights
        2. Promote disclosure of inventions to the public
        3. Balance between inventor rights and public interest
        4. Prevent monopolistic practices
        
        The Act was significantly amended in 2005 to comply with TRIPS (Trade-Related Aspects of Intellectual Property Rights) 
        agreement requirements, particularly to allow product patents in pharmaceuticals and agrochemicals.""",
        "source": "Patents Act 1970 — Overview",
        "section": "Overview",
        "category": "Patents Act 1970",
    },
    {
        "id": "section_2_definitions",
        "content": """Section 2 — Definitions (Patents Act, 1970)

Key definitions under the Patents Act:

"Invention" means a new product or process involving an inventive step and capable of industrial application.

"Inventive step" means a feature of an invention that involves technical advance as compared to existing knowledge 
or having economic significance or both and that makes the invention not obvious to a person skilled in the art.

"New invention" means any invention or technology which has not been anticipated by publication in any document 
or used in the country or elsewhere in the world before the date of filing of a patent application.

"Patent" means a patent for any invention granted under this Act.

"Patent agent" means a person for the time being registered under this Act as a patent agent.

"Patentee" means the person for the time being entered on the register as the grantee or proprietor of the patent.

"Priority date" in relation to a claim in a complete specification means the date of filing the application.

"True and first inventor" does not include either the first importer of an invention into India, 
or a person to whom an invention is first communicated from outside India.""",
        "source": "Patents Act 1970 — Section 2",
        "section": "Section 2",
        "category": "Patents Act 1970",
    },
    {
        "id": "section_3_non_patentable",
        "content": """Section 3 — What are not inventions (Patents Act, 1970)

The following are NOT inventions within the meaning of the Act and therefore NOT patentable:

§3(a) an invention which is frivolous or which claims anything obviously contrary to well established natural laws

§3(b) an invention the primary or intended use or commercial exploitation of which could be contrary to public order 
or morality or which causes serious prejudice to human, animal or plant life or health or to the environment

§3(c) the mere discovery of a scientific principle or the formulation of an abstract theory or discovery of any 
living thing or non-living substance occurring in nature

§3(d) the mere discovery of a new form of a known substance which does not result in the enhancement of the known 
efficacy of that substance or the mere discovery of any new property or new use for a known substance or of the 
mere use of a known process, machine or apparatus unless such known process results in a new product or employs 
at least one new reactant.
Explanation to §3(d): Salts, esters, ethers, polymorphs, metabolites, pure form, particle size, isomers, mixtures of isomers, 
complexes, combinations and other derivatives of known substance shall be considered to be the same substance, 
unless they differ significantly in properties with regard to efficacy. [Novartis AG v. Union of India]

§3(e) a substance obtained by a mere admixture resulting only in the aggregation of the properties of the components 
thereof or a process for producing such substance

§3(f) the mere arrangement or re-arrangement or duplication of known devices each functioning independently of one 
another in a known way

§3(g) [Omitted by the Patents (Amendment) Act, 2002]

§3(h) a method of agriculture or horticulture

§3(i) any process for the medicinal, surgical, curative, prophylactic, diagnostic, therapeutic or other treatment of 
human beings or any process for a similar treatment of animals to render them free of disease or to increase their 
economic value or that of their products

§3(j) plants and animals in whole or any part thereof other than micro-organisms but including seeds, varieties and 
species and essentially biological processes for production or propagation of plants and animals

§3(k) a mathematical or business method or a computer programme per se or algorithms

§3(l) a literary, dramatic, musical, cinematographic or any other aesthetic creation whatsoever including 
cinematographic works and television productions

§3(m) a mere scheme or rule or method of performing a mental act or method of playing a game

§3(n) a presentation of information

§3(o) topography of integrated circuits

§3(p) an invention which in effect, is traditional knowledge or which is an aggregation or duplication of known 
properties of traditionally known component or components.
NOTE on §3(p): Critically important for Ayurvedic patents. Any formulation documented in classical Ayurvedic texts 
(Charaka Samhita, Sushruta Samhita, Ashtanga Hridayam) or indexed in the TKDL database cannot be patented under Section 3(p).""",
        "source": "Patents Act 1970 — Section 3",
        "section": "Section 3",
        "category": "Patents Act 1970",
    },
    {
        "id": "section_6_who_can_apply",
        "content": """Section 6 — Persons entitled to apply for patents (Patents Act, 1970)

An application for a patent for an invention may be made by any of the following persons:

1. Any person claiming to be the true and first inventor of the invention

2. Any person being the assignee of the person claiming to be the true and first inventor 
   in respect of the right to make such an application

3. The legal representative of any deceased person who immediately before his death was entitled 
   to make such an application

IMPORTANT: An application for a patent may be made by any of the persons mentioned above either alone or jointly with any other person.

Foreign Applicants:
- Any person (including a foreign national/company) can apply for a patent in India
- Foreign applicants must appoint an Indian patent agent
- PCT (Patent Cooperation Treaty) applications can enter India through the Indian national phase

Who CANNOT apply:
- A person who is not the inventor cannot apply without assignment from the inventor
- A company dissolved or not legally existing cannot hold patents""",
        "source": "Patents Act 1970 — Section 6",
        "section": "Section 6",
        "category": "Patents Act 1970",
    },
    {
        "id": "section_10_specification",
        "content": """Section 10 — Contents of specifications (Patents Act, 1970)

Every specification, whether provisional or complete, shall describe the invention 
and shall begin with a title sufficiently indicating the subject-matter to which the invention relates.

PROVISIONAL SPECIFICATION:
- A provisional specification is used to establish a priority date
- It need not contain claims
- Must describe the nature of the invention
- Complete specification must be filed within 12 months

COMPLETE SPECIFICATION must include:
(a) TITLE — Concisely describe the subject matter
(b) FIELD OF INVENTION — Technical field to which the invention belongs
(c) BACKGROUND — Prior art and problems in existing technology
(d) OBJECTS OF INVENTION — What the invention aims to achieve
(e) STATEMENT OF INVENTION — Brief summary
(f) DETAILED DESCRIPTION — Full description enabling a skilled person to work the invention
    - For Ayurvedic formulations: include composition ratios, preparation method, 
      active ingredients, storage conditions
(g) EXAMPLES — Working examples demonstrating the invention
(h) CLAIMS — The legal protection scope (independent and dependent claims)
    - Claims must be clear, concise, and fully supported by the description
    - Independent claims define the core invention
    - Dependent claims add specific features
(i) ABSTRACT — Not more than 150 words
(j) DRAWINGS — Where necessary (optional for chemical/pharma inventions)

For AYURVEDIC/HERBAL formulations, the specification must demonstrate:
- Enhancement of efficacy over known traditional formulations (to overcome §3(d))
- Novelty beyond traditional texts (to overcome §3(p))
- Specific quantified improvements in bioavailability, efficacy, stability, etc.""",
        "source": "Patents Act 1970 — Section 10",
        "section": "Section 10",
        "category": "Patents Act 1970",
    },
    {
        "id": "section_11a_publication",
        "content": """Section 11A — Publication of applications (Patents Act, 1970)

An application for patent shall not be open to public inspection before the expiry of 
EIGHTEEN MONTHS from the date of filing of application or the date of priority, whichever is earlier.

After 18 months, the application is AUTOMATICALLY PUBLISHED (even without a request).

EARLY PUBLICATION:
- An applicant may request early publication by filing Form 9 with prescribed fee
- Published within 1 month of such request
- Useful when early protection is needed (e.g., before product launch)

Effects of Publication:
1. The application becomes publicly accessible
2. The applicant gets PROVISIONAL PROTECTION from the date of publication
3. If the patent is eventually granted, damages can be claimed from the date of publication
4. Any person can inspect the published application and file pre-grant opposition

What is published:
- Complete specification
- Drawings (if any)
- Abstract
- Claims
- Priority details

NOT published before 18 months:
- Inventions relevant to defense
- Inventions classified by Controller as sensitive""",
        "source": "Patents Act 1970 — Section 11A",
        "section": "Section 11A",
        "category": "Patents Act 1970",
    },
    {
        "id": "patent_filing_process",
        "content": """Patent Filing Process in India — Complete Step-by-Step Guide

STEP 1: PRIOR ART SEARCH
- Search Indian patents: https://ipindiaservices.gov.in/PatentSearch
- Search WIPO PATENTSCOPE: https://patentscope.wipo.int
- Search TKDL for Ayurvedic prior art: https://tkdl.res.in
- Search Google Patents: https://patents.google.com
- Search Espacenet (EPO): https://worldwide.espacenet.com

STEP 2: DRAFTING THE PATENT APPLICATION

Provisional Specification (optional but recommended):
- File Form 1 + Form 2 (provisional)
- Establishes priority date
- Must file complete specification within 12 months

Complete Specification:
- Form 1: Application for Patent
- Form 2: Complete Specification
- Form 3: Statement and Undertaking regarding foreign filing (Section 8)
- Form 5: Declaration as to inventorship
- Form 26: Authorization of Patent Agent (if using an agent)

STEP 3: FILING AT PATENT OFFICE
- Mumbai: Western region (Maharashtra, MP, Goa, Gujarat)
- Delhi: Northern region (UP, Punjab, Haryana, HP, J&K, Rajasthan)
- Chennai: Southern region (TN, AP, Telangana, Kerala, Karnataka)
- Kolkata: Eastern region (WB, Odisha, Bihar, NE states)
- Online filing: https://ipindiaservices.gov.in/

STEP 4: FILING FEES (as of 2024)
- Natural person: ₹1,750 (online), ₹2,000 (physical) for first 30 pages
- Startup/Small entity: ₹4,375 (online)
- Large entity: ₹8,750 (online)
- Each additional page beyond 30: ₹350 (natural person), ₹875 (startup), ₹1,750 (large)

STEP 5: PUBLICATION (Section 11A)
- Automatic at 18 months from priority date
- Or request early publication via Form 9 (₹2,500/₹6,250/₹12,500)

STEP 6: REQUEST FOR EXAMINATION (Section 11B)
- Under the Patents (Amendment) Rules, 2024 (effective 15 March 2024), file Form 18 within 31 months from priority/filing date (48 months applied to earlier applications filed before 15 March 2024)
- Fee: ₹4,000 (natural person), ₹10,000 (startup/small entity), ₹20,000 (large entity)
- Or Form 18A for expedited examination (higher fee)

STEP 7: EXAMINATION
- Patent Office issues First Examination Report (FER)
- Applicant must respond within 6 months (extendable by 3 months on request)
- Objections may include: lack of novelty, obviousness, Section 3 objections

STEP 8: GRANT
- If all objections resolved: Patent is GRANTED
- Patent term: 20 years from filing date
- Annual renewal fees must be paid

STEP 9: POST-GRANT OPPOSITION (Section 25(2))
- Any person can file opposition within 1 year of grant
- Grounds: prior use, prior publication, traditional knowledge, etc.""",
        "source": "Patent Filing Guide",
        "section": "Complete Process",
        "category": "Patent Procedure",
    },
    {
        "id": "tkdl_biopiracy",
        "content": """TKDL — Traditional Knowledge Digital Library

What is TKDL?
The Traditional Knowledge Digital Library (TKDL) is an Indian government initiative to prevent 
biopiracy of India's rich traditional knowledge in Ayurveda, Unani, Siddha, and Yoga.

Established by: Council of Scientific and Industrial Research (CSIR) + Ministry of AYUSH
Website: https://tkdl.res.in

WHAT TKDL CONTAINS:
- 2.16+ lakh medicinal formulations
- 900+ classical Ayurvedic books transcribed
- Covers: Charaka Samhita, Sushruta Samhita, Ashtanga Hridayam, Sharangdhara Samhita
- Available in 5 international languages
- Classified using Traditional Knowledge Resource Classification (TKRC)

HOW TKDL WORKS:
1. Traditional knowledge is documented in a patent-examiner-friendly format
2. Shared with international patent offices (EPO, USPTO, JPO, CIPO, UKIPO)
3. Patent examiners use it to find prior art for Ayurvedic/herbal patent applications
4. If a traditional remedy is in TKDL → it cannot be patented as "novel"

FAMOUS CASES OF BIOPIRACY PREVENTED BY TKDL:
1. TURMERIC PATENT (1995) — USPTO patent for wound-healing was revoked in 1997
   because turmeric use for wounds was documented in ancient Indian texts
2. NEEM PATENT — EPO patent for neem-based fungicide was revoked
3. BASMATI RICE — RiceTec's broad patent on Basmati was narrowed
4. AMLA (Indian Gooseberry) — Multiple cosmetic patents challenged

SECTION 3(p) + TKDL:
Under Section 3(p) of Patents Act, 1970, any invention that is "traditional knowledge" 
or aggregation/duplication of known traditional component properties CANNOT be patented.
If a formulation is in TKDL, it is automatically disqualified under Section 3(p).

WHAT CAN STILL BE PATENTED (despite TKDL):
- Novel delivery systems for traditional ingredients (e.g., nanoparticle delivery of curcumin)
- Synergistic combinations not documented in traditional texts
- Isolated/purified compounds with demonstrated superior efficacy
- Novel extraction/purification processes
- New medical indications with clinical proof (not documented in traditional texts)

ACCESS TO TKDL:
- Full database: Restricted to patent offices and research institutions under agreement
- Public information: Available at tkdl.res.in
- Academic access: Possible under formal agreements""",
        "source": "TKDL — Traditional Knowledge Digital Library",
        "section": "Overview",
        "category": "Traditional Knowledge",
    },
    {
        "id": "biological_diversity_act",
        "content": """Biological Diversity Act, 2002 — Relevance to Ayurvedic Patents

India enacted the Biological Diversity Act, 2002 to implement the Convention on Biological Diversity (CBD).

KEY PROVISIONS RELEVANT TO AYURVEDIC PATENTS:

Section 3 — RESTRICTION ON ACCESS TO BIOLOGICAL RESOURCES:
No person who is not a citizen of India, or a body corporate not incorporated in India, 
shall without previous approval of National Biodiversity Authority (NBA):
- Obtain any biological resource occurring in India or knowledge associated therewith
- Apply for intellectual property rights based on such resources/knowledge

Section 6 — IP RIGHTS REQUIRING NBA APPROVAL:
No person shall apply for ANY intellectual property right (including patents) in India or abroad 
for any invention based on:
(a) Any research or information on a biological resource obtained from India
(b) Without prior approval of the NBA

Section 18 — National Biodiversity Authority (NBA):
The NBA has power to:
- Grant or reject approvals for access to biological resources
- Impose conditions (including benefit sharing)
- Oppose IP rights granted contrary to the Act

ABS (ACCESS AND BENEFIT SHARING) FRAMEWORK:
- If you use Indian biological resources for your Ayurvedic product
- You must share benefits with the local communities who have preserved that knowledge
- Benefit sharing is mandatory for commercial exploitation

CONSEQUENCES OF VIOLATION:
- Patent application can be opposed under Section 25(1)(j) / 25(2)(j) or revoked under Section 64(1)(p) of the Patents Act, 1970 for non-disclosure or wrongful mention of source/geographical origin of biological material (mandatory under Section 10(4)(d)(ii)(D))
- NBA approval under Section 6 of the Biological Diversity Act, 2002 is required prior to grant of IPR (and prior to filing for foreign entities under Section 3)
- NBA can oppose patents at any IP office (Indian or foreign)
- Statutory penalties apply under Section 55 of the Biological Diversity Act, 2002 (as amended in 2023)

PRACTICAL STEPS FOR AYURVEDIC INNOVATORS:
1. Check if your ingredients are covered biological resources
2. Apply to State Biodiversity Board (SBB) for access
3. For commercial use, apply to NBA for approval
4. Include benefit sharing arrangements in your business plan
5. Ensure compliance before filing patents

IMPORTANT: Even Indian citizens and Indian companies need to inform the SBB 
about their use of local biological resources under Section 7.""",
        "source": "Biological Diversity Act 2002",
        "section": "Overview",
        "category": "Biological Diversity",
    },
    {
        "id": "wipo_patentscope_ayurveda",
        "content": """WIPO PATENTSCOPE — Ayurvedic Patent Search Guide

WIPO PATENTSCOPE (https://patentscope.wipo.int) is the world's most comprehensive 
patent database with 110+ million patent documents.

SEARCHING AYURVEDIC PATENTS ON PATENTSCOPE:

Recommended search terms for Ayurvedic innovations:
- "ayurvedic medicine formulation"
- "medicinal plant extract"
- "herbal composition"
- "turmeric curcumin medicinal"
- "neem azadirachta formulation"
- "traditional Indian medicine"
- "Withania somnifera" (Ashwagandha)
- "Bacopa monnieri" (Brahmi)
- "Phyllanthus emblica" (Amla)
- "Boswellia serrata" (Shallaki)
- "Tinospora cordifolia" (Guduchi)

IPC CODES FOR AYURVEDIC PATENTS:
- A61K36/00 — Medicinal preparations of undetermined constitution containing algae, 
  lichens, fungi or plants, or derivatives thereof
- A61K36/06 — Fungi
- A61K36/18 — Commelinaceae (includes plants)
- A61K36/82 — Theaceae (Tea family)
- A61K36/899 — Zingiberaceae (includes turmeric, ginger)
- A61K31/00 — Medicinal preparations containing organic active ingredients
- A61P1/00 to A61P43/00 — Therapeutic applications

UNDERSTANDING PATENT DOCUMENTS:
Each patent has:
1. Title — Brief name of the invention
2. Abstract — Summary of the invention
3. Description — Detailed technical disclosure
4. Claims — Legal protection scope (most important part)
5. Priority data — Filing dates and country
6. Inventor(s) and Applicant(s)
7. IPC Classification

ASSESSING PATENTABILITY:
For an Ayurvedic formulation to be patentable:
1. NOVELTY — Not documented in TKDL, classical texts, or previous patents
2. INVENTIVE STEP — Not obvious to Ayurvedic practitioner/pharmacologist
3. INDUSTRIAL APPLICATION — Must be commercially useful
4. OVERCOME SECTION 3(p) — Must show something beyond traditional knowledge
5. OVERCOME SECTION 3(d) — Must show enhanced efficacy with data

IP INDIA PATENT SEARCH:
For Indian-specific patents: https://ipindiaservices.gov.in/PatentSearch
Search by: Publication number, Application number, Applicant name, 
Patent title, IPC code, Date range""",
        "source": "WIPO PATENTSCOPE Guide",
        "section": "Overview",
        "category": "Patent Search",
    },
    {
        "id": "patent_application_forms",
        "content": """Patent Application Forms — Complete Reference (India)

FORM 1 — Application for Grant of Patent
- Who files: Applicant (inventor, assignee)
- When: At the time of filing
- Includes: Applicant details, inventor details, title of invention, priority claim
- Fee: Varies by entity type

FORM 2 — Provisional/Complete Specification
- Contents for Provisional: Title, field, description of invention (without claims)
- Contents for Complete: Full specification with claims, abstract, drawings
- Provisional → Complete: Must file within 12 months

FORM 3 — Statement and Undertaking (Section 8)
- Must declare if same/similar application filed in any foreign country
- If filed abroad, must provide details (application number, country, status)
- Must update Form 3 as foreign application progresses

FORM 5 — Declaration as to Inventorship
- Signed by all true and first inventors
- Declares they claim to be the first and true inventors
- Must be signed within 2 months of filing

FORM 9 — Request for Early Publication
- To publish before automatic 18-month date
- Published within 1 month of request
- Fee: ₹2,500 (natural person) / ₹6,250 (startup) / ₹12,500 (large)

FORM 18 — Request for Examination (Section 11B)
- Must file within 31 months from priority/filing date under Patents (Amendment) Rules, 2024 (48 months for applications filed prior to 15 March 2024)
- Fee: ₹4,000 / ₹10,000 / ₹20,000
- If not filed, application is treated as withdrawn

FORM 18A — Request for Expedited Examination
- For startup/small entity/female applicants or if India is elected/designated in PCT
- Higher fee applies

FORM 26 — Authorization of Patent Agent
- If using a patent agent/attorney
- Grants power of attorney to agent to act on behalf of applicant

FORM 27 — Statement Regarding Working of Patent
- Under Patents (Amendment) Rules, 2024, filed once every three financial years (previously annually)
- Declares whether the patented invention has been commercially worked in India
- Non-compliance is subject to penalties under Section 122 of the Patents Act, 1970

RENEWAL FEES (after grant):
- Patent term: 20 years from filing date
- Annual renewal fees must be paid to keep patent in force
- Failure to pay = patent lapses""",
        "source": "Patent Application Forms Reference",
        "section": "Forms",
        "category": "Patent Procedure",
    },
]


# ── Ingestion Pipeline ───────────────────────────────────────
class DocumentIngestion:
    def __init__(self, chunk_size: int = 1000, chunk_overlap: int = 200):
        self.text_splitter = RecursiveCharacterTextSplitter(
            chunk_size=chunk_size,
            chunk_overlap=chunk_overlap,
            length_function=len,
            separators=["\n\n", "\n", "§", ". ", " ", ""],
        )

    def get_embedded_documents(self) -> list[Document]:
        """Return built-in knowledge base as LangChain Documents."""
        docs = []
        for item in EMBEDDED_KNOWLEDGE:
            doc = Document(
                page_content=item["content"],
                metadata={
                    "source":   item["source"],
                    "section":  item.get("section", ""),
                    "category": item.get("category", ""),
                    "id":       item["id"],
                },
            )
            docs.append(doc)
        logger.info(f"Loaded {len(docs)} embedded knowledge documents")
        return docs

    def download_pdf(self, url: str, name: str) -> Optional[Path]:
        """Download a PDF from URL."""
        dest = RAW_DIR / f"{name}.pdf"
        if dest.exists():
            logger.info(f"PDF already downloaded: {dest.name}")
            return dest

        try:
            logger.info(f"Downloading PDF: {url}")
            response = requests.get(url, timeout=60, headers={
                "User-Agent": "IP-SHAKTI-SAHAYAK/1.0 Research Bot"
            })
            response.raise_for_status()
            dest.write_bytes(response.content)
            logger.info(f"Downloaded: {dest.name} ({len(response.content)//1024} KB)")
            return dest
        except Exception as e:
            logger.error(f"PDF download failed for {url}: {e}")
            return None

    def extract_pdf_text(self, pdf_path: Path) -> str:
        """Extract text from PDF using PyMuPDF."""
        try:
            doc = fitz.open(str(pdf_path))
            text_parts = []
            for page_num, page in enumerate(doc):
                text = page.get_text("text")
                if text.strip():
                    text_parts.append(f"\n--- Page {page_num + 1} ---\n{text}")
            doc.close()
            return "\n".join(text_parts)
        except Exception as e:
            logger.error(f"PDF extraction error: {e}")
            return ""

    def download_html(self, url: str, name: str) -> Optional[str]:
        """Download and parse HTML page."""
        try:
            response = requests.get(url, timeout=30, headers={
                "User-Agent": "IP-SHAKTI-SAHAYAK/1.0 Research Bot"
            })
            response.raise_for_status()
            soup = BeautifulSoup(response.content, "html.parser")

            # Remove scripts, styles, nav
            for tag in soup(["script", "style", "nav", "header", "footer", "aside"]):
                tag.decompose()

            h2t = HTML2Text()
            h2t.ignore_links = False
            h2t.ignore_images = True
            markdown = h2t.handle(str(soup))
            return markdown
        except Exception as e:
            logger.error(f"HTML download failed for {url}: {e}")
            return None

    def chunk_text(self, text: str, metadata: dict) -> list[Document]:
        """Split text into chunks and create LangChain Documents."""
        docs = self.text_splitter.create_documents(
            texts=[text],
            metadatas=[metadata],
        )
        return docs

    def ingest_all_sources(self) -> list[Document]:
        """Ingest all sources and return chunked documents."""
        all_docs = []

        # 1. Embedded knowledge (always available)
        all_docs.extend(self.get_embedded_documents())

        # 2. Try to download external sources
        for name, config in SOURCES.items():
            logger.info(f"Processing source: {name}")
            metadata = {
                "source":   config["category"],
                "category": config["category"],
                "section":  config.get("section_prefix", ""),
                "url":      config["url"],
            }

            if config["type"] == "pdf":
                pdf_path = self.download_pdf(config["url"], name)
                if pdf_path:
                    text = self.extract_pdf_text(pdf_path)
                    if text:
                        chunks = self.chunk_text(text, metadata)
                        all_docs.extend(chunks)
                        logger.info(f"Added {len(chunks)} chunks from {name}")

            elif config["type"] == "html":
                text = self.download_html(config["url"], name)
                if text:
                    chunks = self.chunk_text(text, metadata)
                    all_docs.extend(chunks)
                    logger.info(f"Added {len(chunks)} chunks from {name}")

        logger.info(f"Total documents for ingestion: {len(all_docs)}")
        return all_docs


if __name__ == "__main__":
    logging.basicConfig(level=logging.INFO)
    ingestion = DocumentIngestion()
    docs = ingestion.ingest_all_sources()
    print(f"✅ Processed {len(docs)} document chunks")
