"""
IP SHAKTI SAHAYAK — ChromaDB RAG Retriever with Hybrid Search (BM25 + Dense + Exact Statutory Routing)
"""
import os
import re
import sqlite3
import logging
from pathlib import Path
from typing import List, Tuple, Dict, Any, Optional

try:
    from langchain_chroma import Chroma
except ImportError:
    try:
        from langchain_community.vectorstores import Chroma
    except ImportError:
        Chroma = None

try:
    from langchain_core.documents import Document
except ImportError:
    from langchain.schema import Document

try:
    from rank_bm25 import BM25Okapi
except ImportError:
    BM25Okapi = None

try:
    from patent_search.normalizer import normalize_multilingual_patent_query
except ImportError:
    def normalize_multilingual_patent_query(q: str) -> str:
        return q

logger = logging.getLogger(__name__)

EMBED_MODEL = "sentence-transformers/paraphrase-multilingual-MiniLM-L12-v2"


class RAGRetriever:
    def __init__(self, db_path: str = "./data/chroma_db"):
        self.db_path = db_path
        self.vectorstore = None
        self.bm25 = None
        self.all_docs: List[Document] = []
        self.lightweight_mode = os.getenv("LIGHTWEIGHT_RAG", "0").lower() in ("1", "true", "yes")
        self._load_or_create()
        self._build_bm25_index()

    def _load_or_create(self):
        """Load ChromaDB (full mode) or SQLite corpus directly (lightweight low-RAM mode)."""
        if self.lightweight_mode:
            logger.info("Running in LIGHTWEIGHT_RAG mode (BM25 + statutory routing, skipping PyTorch/MiniLM)")
            self._load_from_sqlite()
            return

        try:
            from langchain_community.embeddings import HuggingFaceEmbeddings
        except ImportError:
            logger.warning("HuggingFaceEmbeddings unavailable — falling back to LIGHTWEIGHT_RAG mode")
            self.lightweight_mode = True
            self._load_from_sqlite()
            return

        logger.info(f"Loading embeddings model: {EMBED_MODEL}")
        self.embeddings = HuggingFaceEmbeddings(
            model_name=EMBED_MODEL,
            model_kwargs={"device": "cpu"},
            encode_kwargs={"normalize_embeddings": True},
        )

        db_dir = Path(self.db_path)
        if Chroma is not None and db_dir.exists() and any(db_dir.iterdir()):
            logger.info(f"Loading existing ChromaDB from {self.db_path}")
            self.vectorstore = Chroma(
                persist_directory=self.db_path,
                embedding_function=self.embeddings,
                collection_name="ip_shakti",
            )
            count = self.vectorstore._collection.count()
            logger.info(f"Loaded {count} documents from ChromaDB")
        else:
            logger.info("ChromaDB not found — initializing with embedded knowledge base...")
            self._initialize_db()

    def _load_from_sqlite(self):
        """Load pre-ingested documents and metadata directly from chroma.sqlite3 without loading PyTorch."""
        sqlite_file = Path(self.db_path) / "chroma.sqlite3"
        texts: List[str] = []
        metadatas: List[Dict[str, Any]] = []

        if sqlite_file.exists():
            try:
                conn = sqlite3.connect(str(sqlite_file))
                rows = conn.execute(
                    "SELECT id, key, string_value, int_value, float_value, bool_value FROM embedding_metadata"
                ).fetchall()
                conn.close()

                grouped: Dict[int, Dict[str, Any]] = {}
                for row_id, key, s_val, i_val, f_val, b_val in rows:
                    entry = grouped.setdefault(row_id, {"_doc": "", "_meta": {}})
                    val = s_val if s_val is not None else (i_val if i_val is not None else (f_val if f_val is not None else b_val))
                    if key == "chroma:document":
                        entry["_doc"] = val or ""
                    elif val is not None:
                        entry["_meta"][key] = val

                for entry in grouped.values():
                    if entry["_doc"]:
                        texts.append(entry["_doc"])
                        metadatas.append(entry["_meta"])
                logger.info(f"Loaded {len(texts)} stored chunks directly from chroma.sqlite3")
            except Exception as e:
                logger.warning(f"Could not read chroma.sqlite3 directly: {e}")

        if not texts:
            from rag.ingestion import DocumentIngestion
            docs = DocumentIngestion().get_embedded_documents()
            texts = [d.page_content for d in docs]
            metadatas = [d.metadata or {} for d in docs]
            logger.info(f"Loaded {len(texts)} embedded documents directly")

        self._index_pairs(texts, metadatas)

    def _initialize_db(self):
        """Initialize ChromaDB with embedded knowledge base."""
        from rag.ingestion import DocumentIngestion

        ingestion = DocumentIngestion()
        docs = ingestion.get_embedded_documents()

        if not docs:
            logger.error("No documents to ingest!")
            return

        self.vectorstore = Chroma.from_documents(
            documents=docs,
            embedding=self.embeddings,
            persist_directory=self.db_path,
            collection_name="ip_shakti",
        )
        logger.info(f"Created ChromaDB with {len(docs)} documents")

    def _index_pairs(self, texts: List[str], metadatas: List[Dict[str, Any]]):
        """Build deduplicated BM25 index over text/metadata pairs."""
        if not BM25Okapi:
            return
        self.all_docs = []
        tokenized_corpus = []
        seen_chunks = set()

        for text, meta in zip(texts, metadatas):
            if not text or not text.strip():
                continue
            dedup_key = re.sub(r'\s+', ' ', text.strip())[:200]
            if dedup_key in seen_chunks:
                continue
            seen_chunks.add(dedup_key)
            doc = Document(page_content=text, metadata=meta or {})
            self.all_docs.append(doc)
            tokenized_corpus.append(self._tokenize(text))

        if tokenized_corpus:
            self.bm25 = BM25Okapi(tokenized_corpus)
            logger.info(f"✅ Built BM25 index over {len(self.all_docs)} unique documents (from {len(texts)} stored)")

    def _build_bm25_index(self):
        """Build deduplicated BM25 index over unique chunks for accurate keyword & exact phrase retrieval."""
        if self.bm25 is not None or not self.vectorstore or not BM25Okapi:
            return
        try:
            raw_data = self.vectorstore.get(include=["documents", "metadatas"])
            texts = raw_data.get("documents", [])
            metadatas = raw_data.get("metadatas", [])
            self._index_pairs(texts, metadatas)
        except Exception as e:
            logger.warning(f"Could not initialize BM25 index: {e}")

    @staticmethod
    def _tokenize(text: str) -> List[str]:
        """Simple, robust tokenization for BM25."""
        return re.findall(r'\b[a-zA-Z0-9_\(\)]+\b', text.lower())

    @staticmethod
    def _doc_key(doc: Document) -> str:
        return re.sub(r'\s+', ' ', doc.page_content.strip())[:160]

    def _detect_exact_legal_targets(self, query: str) -> List[str]:
        """
        Identify explicit legal targets (Sections, Rules, Forms, Acts) in English, Kannada, or Hindi queries.
        """
        targets = []
        normalized = normalize_multilingual_patent_query(query)
        q = f"{query} {normalized}".lower()
        
        # Section 3 sub-clauses (supports English, Kannada 'ಸೆಕ್ಷನ್ 3(p)', Hindi 'धारा 3(p)')
        for sub in ['p', 'd', 'e', 'h', 'i', 'j', 'k', 'b', 'c', 'a', 'f', 'g', 'l', 'm', 'n', 'o']:
            if (
                f"section 3({sub})" in q
                or f"section 3 ({sub})" in q
                or f"sec 3({sub})" in q
                or f"§3({sub})" in q
                or f"3({sub})" in q
            ):
                targets.append(f"§3({sub})")
                targets.append(f"section 3({sub})")
                
        # Key general sections
        sections = ['2', '3', '6', '8', '10', '11a', '11b', '25', '53', '64', '84', '92']
        for s in sections:
            if (
                re.search(rf'\bsection\s+{s}\b', q)
                or re.search(rf'\bsec\.?\s+{s}\b', q)
                or f"ಸೆಕ್ಷನ್ {s}" in q
                or f"धारा {s}" in q
            ):
                targets.append(f"section {s}")
                
        # Key Forms
        forms = ['form 1', 'form 2', 'form 3', 'form 5', 'form 9', 'form 18', 'form 18a', 'form 26', 'form 27']
        for f in forms:
            if f in q:
                targets.append(f)
                
        # Acts & Databases (English + Kannada + Hindi)
        if any(k in q for k in ["biological diversity", "bda", "nba", "biodiversity", "ಜೈವಿಕ ವೈವಿಧ್ಯ", "जैव विविधता"]):
            targets.append("biological diversity")
        if any(k in q for k in ["tkdl", "traditional knowledge", "ಸಾಂಪ್ರದಾಯಿಕ ಜ್ಞಾನ", "पारंपरिक ज्ञान", "ayurved", "ಆಯುರ್ವೇದ", "आयुर्वेद"]):
            targets.append("tkdl")
            targets.append("§3(p)")
        if "patentscope" in q or "wipo" in q:
            targets.append("patentscope")
            
        # Deduplicate preserving order
        return list(dict.fromkeys(targets))

    def search(self, query: str, k: int = 6) -> List[Document]:
        """
        Hybrid retrieval combining Dense Vector Search, BM25 Keyword Search,
        and Exact Statutory Routing via Reciprocal Rank Fusion (RRF).
        """
        if not self.vectorstore and not self.all_docs:
            logger.warning("Retriever not initialized")
            return []

        normalized_q = normalize_multilingual_patent_query(query)
        bm25_query = f"{query} {normalized_q}".strip()

        # 1. Dense Semantic Vector Search (when full vectorstore is active)
        dense_docs = []
        if self.vectorstore:
            try:
                dense_docs = self.vectorstore.similarity_search(query, k=k * 3)
            except Exception as e:
                logger.error(f"Dense vector search error: {e}")

        # 2. BM25 Keyword Search (uses normalized English + original tokens)
        bm25_docs = []
        if self.bm25 and self.all_docs:
            try:
                tokens = self._tokenize(bm25_query)
                if tokens:
                    scores = self.bm25.get_scores(tokens)
                    ranked_indices = sorted(range(len(scores)), key=lambda i: scores[i], reverse=True)[:k * 3]
                    bm25_docs = [self.all_docs[i] for i in ranked_indices if scores[i] > 0]
            except Exception as e:
                logger.error(f"BM25 search error: {e}")

        # 3. Exact Statutory Targets Detection
        legal_targets = self._detect_exact_legal_targets(query)
        logger.info(f"Query '{query[:50]}' detected legal targets: {legal_targets}")

        # 4. Reciprocal Rank Fusion (RRF) with strict deduplication
        doc_scores: Dict[str, float] = {}
        doc_map: Dict[str, Document] = {}

        for rank, doc in enumerate(dense_docs, 1):
            key = self._doc_key(doc)
            if key not in doc_map:
                doc_map[key] = doc
                doc_scores[key] = doc_scores.get(key, 0.0) + (1.0 / (60.0 + rank))

        for rank, doc in enumerate(bm25_docs, 1):
            key = self._doc_key(doc)
            doc_map[key] = doc
            doc_scores[key] = doc_scores.get(key, 0.0) + (1.3 / (60.0 + rank))

        # Exact statutory target boost across candidates & full corpus
        if legal_targets:
            for key, doc in list(doc_map.items()):
                content_lower = doc.page_content.lower()
                meta_section = str(doc.metadata.get("section", "")).lower()
                for target in legal_targets:
                    if target in content_lower or target in meta_section:
                        doc_scores[key] = doc_scores.get(key, 0.0) + 0.15

            for doc in self.all_docs:
                key = self._doc_key(doc)
                content_lower = doc.page_content.lower()
                meta_section = str(doc.metadata.get("section", "")).lower()
                meta_source = str(doc.metadata.get("source", "")).lower()
                for target in legal_targets:
                    if (
                        target in meta_section
                        or target in meta_source
                        or f"{target} " in content_lower
                        or (target.startswith("§3(") and "what are not inventions" in content_lower)
                    ):
                        doc_map[key] = doc
                        doc_scores[key] = doc_scores.get(key, 0.0) + 0.25

        # 5. Sort by fused score
        sorted_keys = sorted(doc_scores.keys(), key=lambda x: doc_scores[x], reverse=True)
        final_docs = [doc_map[key] for key in sorted_keys[:k]]

        return final_docs if final_docs else dense_docs[:k]

    def search_with_scores(self, query: str, k: int = 5):
        """Search with relevance scores."""
        if not self.vectorstore:
            return []
        try:
            return self.vectorstore.similarity_search_with_relevance_scores(query, k=k)
        except Exception as e:
            logger.error(f"Search with scores error: {e}")
            return []
