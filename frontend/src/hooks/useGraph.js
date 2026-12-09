/**
 * useGraph hook — manages graph explorer state.
 */
import { useState, useCallback } from 'react'
import { searchGraph, getGraphNeighbors } from '../services/api'

export function useGraph() {
  const [elements, setElements] = useState({ nodes: [], edges: [] })
  const [loading, setLoading] = useState(false)
  const [selected, setSelected] = useState(null)

  const search = useCallback(async (query) => {
    setLoading(true)
    try {
      const res = await searchGraph(query)
      const entities = res.data.results ?? []
      setElements({
        nodes: entities.map((e) => ({ data: { id: e.entity_id, label: e.name, type: e.node_type } })),
        edges: [],
      })
    } catch (e) {
      console.error('Graph search error', e)
    } finally {
      setLoading(false)
    }
  }, [])

  const expandNeighbors = useCallback(async (entityId) => {
    setLoading(true)
    try {
      const res = await getGraphNeighbors(entityId)
      const data = res.data
      const newNodes = (data.neighbors ?? []).map((n) => ({
        data: { id: n.entity_id, label: n.name, type: n.node_type },
      }))
      const newEdges = (data.relationships ?? []).map((r, i) => ({
        data: { id: `e-${i}`, source: r.source_id, target: r.target_id, label: r.relation_type },
      }))
      setElements((prev) => ({
        nodes: [...prev.nodes, ...newNodes.filter(n => !prev.nodes.find(p => p.data.id === n.data.id))],
        edges: [...prev.edges, ...newEdges],
      }))
    } catch (e) {
      console.error('Expand neighbors error', e)
    } finally {
      setLoading(false)
    }
  }, [])

  return { elements, loading, selected, setSelected, search, expandNeighbors }
}
