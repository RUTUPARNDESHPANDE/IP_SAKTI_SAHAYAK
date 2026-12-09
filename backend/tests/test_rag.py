"""RAG service stub tests."""
from app.services.rag_service import RAGService


def test_rag_service_stub_returns_empty_list():
    svc = RAGService()
    results = svc.retrieve("test query")
    assert isinstance(results, list)
    assert len(results) == 0
