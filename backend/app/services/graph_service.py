"""Graph service — Neo4j knowledge graph queries.

Milestone 3 will complete this implementation.
Currently provides interface stubs.
"""
import logging
from typing import Optional

logger = logging.getLogger(__name__)


class GraphService:
    """Manages Neo4j connection and Cypher queries."""

    def __init__(self):
        self._driver = None
        logger.warning("GraphService: Neo4j not yet connected. Milestone 3 required.")

    def search_entities(self, name: str, node_type: Optional[str] = None) -> list[dict]:
        """Search for entities by name or alias."""
        # TODO (Milestone 3): run Cypher MATCH query
        return []

    def get_entity(self, entity_id: str) -> Optional[dict]:
        """Retrieve an entity and its properties by ID."""
        # TODO (Milestone 3)
        return None

    def get_neighbors(self, entity_id: str, depth: int = 1) -> dict:
        """Return entity with related nodes and relationships."""
        # TODO (Milestone 3)
        return {}

    def close(self):
        if self._driver:
            self._driver.close()


graph_service = GraphService()
