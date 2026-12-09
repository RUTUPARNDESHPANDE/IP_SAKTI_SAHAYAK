/**
 * useChat hook — manages chat state and backend communication.
 */
import { useState, useCallback } from 'react'
import { sendChat } from '../services/api'

export function useChat() {
  const [messages, setMessages] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)

  const sendMessage = useCallback(async (question, language, jurisdiction) => {
    setLoading(true)
    setError(null)
    // Add user message immediately
    setMessages((prev) => [
      ...prev,
      { role: 'user', content: question, ts: Date.now() },
    ])
    try {
      const res = await sendChat(question, language, jurisdiction)
      const data = res.data
      setMessages((prev) => [
        ...prev,
        { role: 'assistant', content: data.answer, citations: data.citations,
          patentRecords: data.patent_records,
          officialPortals: data.official_portals,
          relatedEntities: data.related_entities,
          confidenceLevel: data.confidence_level,
          expertReviewRecommended: data.expert_review_recommended,
          disclaimer: data.disclaimer,
          ts: Date.now() },
      ])
    } catch (err) {
      setError(err.message)
      setMessages((prev) => [
        ...prev,
        { role: 'error', content: err.message, ts: Date.now() },
      ])
    } finally {
      setLoading(false)
    }
  }, [])

  const clearChat = useCallback(() => {
    setMessages([])
    setError(null)
  }, [])

  return { messages, loading, error, sendMessage, clearChat }
}
