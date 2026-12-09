"""GET /graph/* — Knowledge graph entity and traversal endpoints."""
import logging
from fastapi import APIRouter, HTTPException, Query
from app.models.graph import GraphEntity, GraphNeighborsResponse, GraphSearchResponse

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/graph")


@router.get("/entity/{entity_id}", response_model=GraphEntity, summary="Get graph entity")
async def get_entity(entity_id: str):
    """Retrieve a single knowledge graph entity by ID."""
    # TODO (Milestone 3): query Neo4j via graph_service
    raise HTTPException(status_code=404, detail=f"Entity '{entity_id}' not found. Graph is being populated in Milestone 3.")


@router.get("/neighbors/{entity_id}", response_model=GraphNeighborsResponse, summary="Get entity neighbors")
async def get_neighbors(entity_id: str, depth: int = Query(1, ge=1, le=3)):
    """Traverse the graph from the given entity up to the specified depth."""
    # TODO (Milestone 3): query Neo4j via graph_service
    raise HTTPException(status_code=404, detail=f"Entity '{entity_id}' not found.")


@router.get("/search", response_model=GraphSearchResponse, summary="Search graph entities")
async def search_graph(
    q: str = Query(..., min_length=1),
    node_type: str = Query(None),
    jurisdiction: str = Query(None),
):
    """Search for entities in the knowledge graph by name or alias."""
    # TODO (Milestone 3): query Neo4j via graph_service
    return GraphSearchResponse(results=[], total=0)
