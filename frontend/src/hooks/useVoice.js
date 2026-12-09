/**
 * useVoice hook — Bhashini voice input (ASR) and browser TTS fallback
 */
import { useState, useRef, useCallback } from 'react'

const LANG_MAP = { en: 'en-IN', hi: 'hi-IN', kn: 'kn-IN' }
const BACKEND_URL = '/api'

export function useVoice(language = 'en') {
  const [isRecording, setIsRecording]   = useState(false)
  const [transcript, setTranscript]     = useState('')
  const [error, setError]               = useState(null)
  const mediaRecorder = useRef(null)
  const audioChunks   = useRef([])
  const streamRef     = useRef(null)
  const recognitionRef = useRef(null)

  // ── Start Recording (Bhashini or Web Speech fallback) ──
  const startRecording = useCallback(async () => {
    if (isRecording) return
    setError(null)
    setTranscript('')

    // Try MediaRecorder + Bhashini API first
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { sampleRate: 16000, channelCount: 1, echoCancellation: true, noiseSuppression: true }
      })
      streamRef.current = stream
      audioChunks.current = []

      const mimeType = MediaRecorder.isTypeSupported('audio/webm') ? 'audio/webm' : 'audio/ogg'
      mediaRecorder.current = new MediaRecorder(stream, { mimeType })

      mediaRecorder.current.ondataavailable = (e) => {
        if (e.data.size > 0) audioChunks.current.push(e.data)
      }

      mediaRecorder.current.onstop = async () => {
        await processBhashiniASR(mimeType)
      }

      mediaRecorder.current.start(250)
      setIsRecording(true)

    } catch (err) {
      // Fallback to Web Speech API
      startWebSpeechFallback()
    }
  }, [isRecording, language])

  // ── Stop Recording ────────────────────────────────────
  const stopRecording = useCallback(() => {
    if (mediaRecorder.current && mediaRecorder.current.state !== 'inactive') {
      mediaRecorder.current.stop()
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(t => t.stop())
      streamRef.current = null
    }
    if (recognitionRef.current) {
      recognitionRef.current.stop()
      recognitionRef.current = null
    }
    setIsRecording(false)
  }, [])

  // ── Send audio to Bhashini ASR ────────────────────────
  const processBhashiniASR = async (mimeType) => {
    if (!audioChunks.current.length) return

    const audioBlob = new Blob(audioChunks.current, { type: mimeType })
    const reader = new FileReader()

    reader.onload = async () => {
      const base64 = reader.result.split(',')[1]
      try {
        const res = await fetch(`${BACKEND_URL}/asr`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ audio_base64: base64, language, format: 'webm' }),
          signal: AbortSignal.timeout(20000),
        })

        if (res.ok) {
          const data = await res.json()
          if (data.transcript) {
            setTranscript(data.transcript)
            return
          }
        }
      } catch {}

      // If Bhashini fails, trigger Web Speech
      startWebSpeechFallback()
    }

    reader.readAsDataURL(audioBlob)
  }

  // ── Web Speech API Fallback ───────────────────────────
  const startWebSpeechFallback = useCallback(() => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition
    if (!SpeechRecognition) {
      setError('Voice input not supported in this browser. Please type your question.')
      return
    }

    const recognition = new SpeechRecognition()
    recognition.lang = LANG_MAP[language] || 'en-IN'
    recognition.continuous = false
    recognition.interimResults = true
    recognition.maxAlternatives = 1

    recognition.onstart = () => setIsRecording(true)

    recognition.onresult = (event) => {
      let final = ''
      for (let i = event.resultIndex; i < event.results.length; i++) {
        if (event.results[i].isFinal) final += event.results[i][0].transcript
      }
      if (final) setTranscript(final)
    }

    recognition.onerror = (event) => {
      setError(`Speech error: ${event.error}`)
      setIsRecording(false)
    }

    recognition.onend = () => setIsRecording(false)

    recognition.start()
    recognitionRef.current = recognition
  }, [language])

  // ── Browser TTS (fallback when Bhashini TTS unavailable) ──
  const browserSpeak = useCallback((text, speed = 1.0) => {
    // Try Bhashini TTS via backend first
    fetch(`${BACKEND_URL}/tts`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: text.substring(0, 500), language, speed }),
      signal: AbortSignal.timeout(15000),
    })
      .then(res => res.ok ? res.json() : null)
      .then(data => {
        if (data?.audio_base64) {
          playBase64Audio(data.audio_base64, speed)
        } else {
          nativeBrowserSpeak(text, language, speed)
        }
      })
      .catch(() => nativeBrowserSpeak(text, language, speed))
  }, [language])

  return { isRecording, transcript, error, startRecording, stopRecording, browserSpeak }
}

// ── Play base64 audio ────────────────────────────────────
function playBase64Audio(base64, speed = 1.0) {
  try {
    const bytes  = atob(base64)
    const buffer = new ArrayBuffer(bytes.length)
    const view   = new Uint8Array(buffer)
    for (let i = 0; i < bytes.length; i++) view[i] = bytes.charCodeAt(i)
    const blob   = new Blob([buffer], { type: 'audio/wav' })
    const url    = URL.createObjectURL(blob)
    const audio  = new Audio(url)
    audio.playbackRate = speed
    audio.play()
    audio.onended = () => URL.revokeObjectURL(url)
  } catch {}
}

// ── Native Web Speech synthesis ──────────────────────────
function nativeBrowserSpeak(text, language, speed) {
  if (!('speechSynthesis' in window)) return
  const langMap = { en: 'en-IN', hi: 'hi-IN', kn: 'kn-IN' }
  window.speechSynthesis.cancel()
  const utterance = new SpeechSynthesisUtterance(text.substring(0, 300))
  utterance.lang  = langMap[language] || 'en-IN'
  utterance.rate  = speed
  window.speechSynthesis.speak(utterance)
}
