/**
 * API client for IP-SAKTI Sahayak backend.
 * All requests go through Vite proxy -> http://localhost:8000
 */
import axios from 'axios'

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  timeout: 60000,
  headers: { 'Content-Type': 'application/json' },
})

// Global error interceptor — surface readable messages
api.interceptors.response.use(
  (res) => res,
  (err) => {
    const message =
      err.response?.data?.detail ||
      err.response?.data?.message ||
      err.message ||
      'An unexpected error occurred.'
    return Promise.reject(new Error(message))
  },
)

export const healthCheck = () => api.get('/health')

export const sendChat = (question, language, jurisdiction, sessionId) =>
  api.post('/chat', { question, language, jurisdiction, session_id: sessionId })

export const searchPatents = (query, jurisdiction = 'All') =>
  api.post('/patent_search', { query, jurisdiction })

export const semanticSearch = (query, language, jurisdiction, topK = 5) =>
  api.post('/search', { query, language, jurisdiction, top_k: topK })

export const listSources = () => api.get('/sources')

export const getSource = (sourceId) => api.get(`/sources/${sourceId}`)

export const classifyFormulation = (data) => api.post('/classify', data)

export const absCheck = (data) => api.post('/abs-check', data)

export const searchGraph = (q, nodeType, jurisdiction) =>
  api.get('/graph/search', { params: { q, node_type: nodeType, jurisdiction } })

export const getGraphEntity = (entityId) => api.get(`/graph/entity/${entityId}`)

export const getGraphNeighbors = (entityId, depth = 1) =>
  api.get(`/graph/neighbors/${entityId}`, { params: { depth } })

export default api
