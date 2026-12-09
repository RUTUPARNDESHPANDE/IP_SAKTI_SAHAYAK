"""
IP SHAKTI SAHAYAK — Data Ingestion Script
Run this script to build/update the ChromaDB knowledge base.
Usage: python scripts/ingest_data.py
"""
import sys
import logging
from pathlib import Path

# Add backend to path
sys.path.insert(0, str(Path(__file__).parent.parent / "backend"))

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
)
logger = logging.getLogger("ingest")


def main():
    from rag.ingestion import DocumentIngestion
    from rag.retriever import RAGRetriever

    logger.info("=" * 60)
    logger.info("IP SHAKTI SAHAYAK — Knowledge Base Ingestion")
    logger.info("=" * 60)

    # Step 1: Load all documents
    ingestion = DocumentIngestion()
    logger.info("\n📚 Loading documents from all sources...")
    docs = ingestion.ingest_all_sources()
    logger.info(f"✅ Loaded {len(docs)} document chunks")

    # Step 2: Initialize retriever and ingest
    db_path = str(Path(__file__).parent.parent / "backend" / "data" / "chroma_db")
    logger.info(f"\n🗄️ Ingesting into ChromaDB at: {db_path}")

    retriever = RAGRetriever(db_path=db_path)
    retriever.ingest_documents(docs)

    # Step 3: Test search
    logger.info("\n🔍 Testing vector search...")
    test_queries = [
        "How to apply for patent in India",
        "What is Section 3(p) traditional knowledge",
        "TKDL biopiracy prevention Ayurveda",
    ]

    for query in test_queries:
        results = retriever.search(query, k=2)
        logger.info(f"\n  Query: '{query}'")
        for doc in results:
            source = doc.metadata.get("source", "?")
            snippet = doc.page_content[:100].replace("\n", " ")
            logger.info(f"    → [{source}] {snippet}...")

    logger.info("\n" + "=" * 60)
    logger.info("✅ Knowledge base ready!")
    logger.info("=" * 60)
    logger.info("\nStart the backend with: cd backend && python main.py")


if __name__ == "__main__":
    main()
