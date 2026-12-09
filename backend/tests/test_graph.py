"""Graph service stub tests."""
from app.services.graph_service import GraphService


def test_graph_search_stub_returns_empty():
    svc = GraphService()
    results = svc.search_entities("ashwagandha")
    assert isinstance(results, list)


def test_graph_get_entity_stub_returns_none():
    svc = GraphService()
    result = svc.get_entity("does-not-exist")
    assert result is None
