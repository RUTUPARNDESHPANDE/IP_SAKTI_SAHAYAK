/**
 * useVoice hook — Live Continuous Speech-to-Text (Web Speech API + Live Streaming ASR Fallback) and TTS
 * Continuously converts spoken audio into text and streams it directly into the input text box.
 */
import { useState, useRef, useCallback, useEffect } from 'react'

const LANG_MAP = {
  en: 'en-IN',
  hi: 'hi-IN',
  kn: 'kn-IN',
  mr: 'mr-IN',
  ta: 'ta-IN',
  te: 'te-IN',
}
const BACKEND_URL = import.meta.env.VITE_API_URL || '/api'

export function useVoice(language = 'en') {
  const [isRecording, setIsRecording]   = useState(false)
  const [isProcessing, setIsProcessing] = useState(false)
  const [isSpeaking, setIsSpeaking]     = useState(false)
  const [transcript, setTranscript]     = useState('')
  const [error, setError]               = useState(null)

  const activeAudioRef   = useRef(null)
  const utteranceRef     = useRef(null)

  const mediaRecorder    = useRef(null)
  const audioChunks      = useRef([])
  const streamRef        = useRef(null)
  const streamTimerRef   = useRef(null)
  const asrInFlightRef   = useRef(false)
  const lastChunkCount   = useRef(0)
  const mimeTypeRef      = useRef('audio/webm')
  const recognitionRef   = useRef(null)
  const baseTextRef      = useRef('')
  const latestTextRef    = useRef('')
  const stoppingRef      = useRef(false)
  const errorOccurredRef = useRef(false)
  const sessionIdRef     = useRef(0)

  const clearStreamTimer = useCallback(() => {
    if (streamTimerRef.current) {
      clearInterval(streamTimerRef.current)
      streamTimerRef.current = null
    }
  }, [])

  const cleanupMedia = useCallback(() => {
    clearStreamTimer()
    if (mediaRecorder.current && mediaRecorder.current.state !== 'inactive') {
      try { mediaRecorder.current.stop() } catch {}
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(t => t.stop())
      streamRef.current = null
    }
  }, [clearStreamTimer])

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      stoppingRef.current = true
      if (recognitionRef.current) {
        try { recognitionRef.current.abort() } catch {}
        recognitionRef.current = null
      }
      cleanupMedia()
    }
  }, [cleanupMedia])

  // Helper: convert Blob -> base64
  const blobToBase64 = (blob) => new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onloadend = () => {
      const result = reader.result || ''
      const idx = result.indexOf(',')
      resolve(idx >= 0 ? result.slice(idx + 1) : '')
    }
    reader.onerror = reject
    reader.readAsDataURL(blob)
  })

  // Send audio snapshot to backend /asr (PyAV + SpeechRecognition / Bhashini)
  const transcribeSnapshot = useCallback(async (isFinal = false, sessionId = sessionIdRef.current) => {
    if (sessionId !== sessionIdRef.current) {
      if (isFinal) setIsProcessing(false)
      return
    }
    if (!audioChunks.current.length) {
      if (isFinal) setIsProcessing(false)
      return
    }
    if (!isFinal && asrInFlightRef.current) return
    if (!isFinal && audioChunks.current.length === lastChunkCount.current) return

    // Wait briefly if a live chunk request is already in flight before final pass
    if (isFinal && asrInFlightRef.current) {
      let waited = 0
      while (asrInFlightRef.current && waited < 4000) {
        if (sessionId !== sessionIdRef.current) {
          setIsProcessing(false)
          return
        }
        await new Promise(r => setTimeout(r, 150))
        waited += 150
      }
    }

    if (sessionId !== sessionIdRef.current) {
      if (isFinal) setIsProcessing(false)
      return
    }

    asrInFlightRef.current = true
    if (isFinal) setIsProcessing(true)
    lastChunkCount.current = audioChunks.current.length

    try {
      const audioBlob = new Blob(audioChunks.current, { type: mimeTypeRef.current })
      const base64 = await blobToBase64(audioBlob)
      if (!base64 || sessionId !== sessionIdRef.current) return

      const res = await fetch(`${BACKEND_URL}/asr`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ audio_base64: base64, language, format: 'webm' }),
        signal: AbortSignal.timeout(15000),
      })

      if (sessionId !== sessionIdRef.current) return

      if (res.ok) {
        const data = await res.json()
        if (sessionId !== sessionIdRef.current) return
        const spoken = (data.transcript || '').trim()
        if (spoken) {
          const prefix = baseTextRef.current
          const combined = prefix ? `${prefix} ${spoken}` : spoken
          latestTextRef.current = combined
          setTranscript(combined)
        } else if (isFinal && latestTextRef.current === baseTextRef.current) {
          setError('Could not detect clear speech. Please check your microphone and speak clearly.')
        }
      } else if (isFinal) {
        setError('Speech service returned an error. Please try again or type your question.')
      }
    } catch {
      if (isFinal && sessionId === sessionIdRef.current) {
        setError('Speech service unreachable. Please check backend connection or type your question.')
      }
    } finally {
      asrInFlightRef.current = false
      if (isFinal) setIsProcessing(false)
    }
  }, [language])

  // ── Live Streaming MediaRecorder Fallback (types every ~2s while speaking) ──
  const startMediaRecorderStreaming = useCallback(async (sessionId = sessionIdRef.current) => {
    if (sessionId !== sessionIdRef.current) return
    if (!navigator.mediaDevices?.getUserMedia) {
      setError('Microphone access is unavailable in this browser. Please type your question.')
      return
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { sampleRate: 16000, channelCount: 1, echoCancellation: true, noiseSuppression: true }
      })
      if (sessionId !== sessionIdRef.current) {
        stream.getTracks().forEach(t => t.stop())
        return
      }
      streamRef.current = stream
      audioChunks.current = []
      lastChunkCount.current = 0
      asrInFlightRef.current = false

      const mimeType = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
        ? 'audio/webm;codecs=opus'
        : (MediaRecorder.isTypeSupported('audio/webm') ? 'audio/webm' : 'audio/ogg')
      mimeTypeRef.current = mimeType

      mediaRecorder.current = new MediaRecorder(stream, { mimeType })

      mediaRecorder.current.ondataavailable = (e) => {
        if (e.data && e.data.size > 0 && sessionId === sessionIdRef.current) {
          audioChunks.current.push(e.data)
        }
      }

      mediaRecorder.current.onstop = async () => {
        clearStreamTimer()
        if (sessionId !== sessionIdRef.current) {
          setIsProcessing(false)
          return
        }
        await transcribeSnapshot(true, sessionId)
      }

      mediaRecorder.current.start(500)
      setIsRecording(true)

      // Stream live partial transcripts every 2 seconds while speaking
      clearStreamTimer()
      streamTimerRef.current = setInterval(() => {
        if (!stoppingRef.current && sessionId === sessionIdRef.current) {
          transcribeSnapshot(false, sessionId)
        }
      }, 2000)
    } catch {
      if (sessionId === sessionIdRef.current) {
        setError('Microphone permission denied. Please allow microphone access in browser settings.')
        setIsRecording(false)
      }
    }
  }, [clearStreamTimer, transcribeSnapshot])

  // ── Start Recording (Live Web Speech API -> Streaming MediaRecorder fallback) ──
  const startRecording = useCallback(async (existingInput = '') => {
    if (isRecording || isProcessing) return
    sessionIdRef.current += 1
    const mySession = sessionIdRef.current

    setError(null)
    stoppingRef.current = false
    errorOccurredRef.current = false
    baseTextRef.current = (existingInput || '').trimEnd()
    latestTextRef.current = baseTextRef.current
    setTranscript('')

    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition
    if (SpeechRecognition) {
      let receivedAnyResult = false
      let emptyRestarts = 0

      const launchRecognition = () => {
        if (mySession !== sessionIdRef.current) return false
        try {
          const recognition = new SpeechRecognition()
          recognition.lang = LANG_MAP[language] || 'en-IN'
          recognition.continuous = true
          recognition.interimResults = true
          recognition.maxAlternatives = 1

          let committedFinal = ''

          recognition.onstart = () => {
            if (mySession === sessionIdRef.current) setIsRecording(true)
          }

          recognition.onresult = (event) => {
            if (mySession !== sessionIdRef.current || stoppingRef.current) return
            receivedAnyResult = true
            emptyRestarts = 0
            let finalPart = ''
            let interimPart = ''

            for (let i = 0; i < event.results.length; i++) {
              const res = event.results[i]
              const text = (res[0]?.transcript || '').trim()
              if (!text) continue
              if (res.isFinal) {
                finalPart = finalPart ? `${finalPart} ${text}` : text
              } else {
                interimPart = interimPart ? `${interimPart} ${text}` : text
              }
            }

            committedFinal = finalPart
            const liveSpoken = [committedFinal, interimPart].filter(Boolean).join(' ').trim()
            if (liveSpoken && mySession === sessionIdRef.current && !stoppingRef.current) {
              const prefix = baseTextRef.current
              const combined = prefix ? `${prefix} ${liveSpoken}` : liveSpoken
              latestTextRef.current = combined
              setTranscript(combined)
            }
          }

          recognition.onerror = (event) => {
            if (mySession !== sessionIdRef.current || event.error === 'aborted' || stoppingRef.current) {
              setIsRecording(false)
              return
            }
            if (event.error === 'no-speech') {
              return
            }
            errorOccurredRef.current = true
            if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
              setError('Microphone access blocked. Allow microphone permission in your browser address bar.')
              setIsRecording(false)
              recognitionRef.current = null
              return
            }
            if (event.error === 'audio-capture') {
              setError('No microphone detected on this device.')
              setIsRecording(false)
              recognitionRef.current = null
              return
            }
            // Fall back cleanly to live streaming MediaRecorder + backend ASR on network/other errors
            recognitionRef.current = null
            errorOccurredRef.current = false
            setIsRecording(false)
            startMediaRecorderStreaming(mySession)
          }

          recognition.onend = () => {
            if (mySession === sessionIdRef.current && !stoppingRef.current && !errorOccurredRef.current) {
              if (!receivedAnyResult) {
                emptyRestarts += 1
                if (emptyRestarts >= 2) {
                  // SpeechRecognition started & ended repeatedly with no results; switch to live MediaRecorder ASR
                  recognitionRef.current = null
                  startMediaRecorderStreaming(mySession)
                  return
                }
              }
              baseTextRef.current = latestTextRef.current
              setTimeout(() => {
                if (mySession === sessionIdRef.current && !stoppingRef.current && !errorOccurredRef.current) {
                  launchRecognition()
                }
              }, 150)
              return
            }
            setIsRecording(false)
            recognitionRef.current = null
          }

          recognitionRef.current = recognition
          recognition.start()
          return true
        } catch {
          return false
        }
      }

      if (launchRecognition()) return
    }

    await startMediaRecorderStreaming(mySession)
  }, [isRecording, isProcessing, language, startMediaRecorderStreaming])

  // ── Stop Recording ────────────────────────────────────
  const stopRecording = useCallback(({ discard = false } = {}) => {
    stoppingRef.current = true
    if (discard) {
      sessionIdRef.current += 1
      audioChunks.current = []
      baseTextRef.current = ''
      latestTextRef.current = ''
      setIsProcessing(false)
      setTranscript('')
    }
    if (recognitionRef.current) {
      try {
        if (discard) {
          recognitionRef.current.abort()
        } else {
          recognitionRef.current.stop()
        }
      } catch {}
      recognitionRef.current = null
    }
    cleanupMedia()
    setIsRecording(false)
  }, [cleanupMedia])

  const resetTranscript = useCallback(() => {
    sessionIdRef.current += 1
    audioChunks.current = []
    baseTextRef.current = ''
    latestTextRef.current = ''
    setTranscript('')
  }, [])

  const clearError = useCallback(() => {
    setError(null)
  }, [])

  // ── Stop active TTS playback ──────────────────────────
  const stopSpeaking = useCallback(() => {
    if (activeAudioRef.current) {
      try {
        activeAudioRef.current.pause()
        activeAudioRef.current.currentTime = 0
      } catch {}
      activeAudioRef.current = null
    }
    if ('speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel()
      } catch {}
    }
    utteranceRef.current = null
    setIsSpeaking(false)
  }, [])

  useEffect(() => stopSpeaking, [stopSpeaking])

  // ── Browser TTS (Bhashini TTS when available, native Web Speech fallback) ──
  const browserSpeak = useCallback((text, speedOrLang = 1.0, maybeSpeed) => {
    if (!text || !text.trim()) return

    let speakLang = language
    let safeSpeed = 1.0
    if (typeof speedOrLang === 'number' && Number.isFinite(speedOrLang)) {
      safeSpeed = speedOrLang
    } else if (typeof speedOrLang === 'string') {
      speakLang = speedOrLang
      if (typeof maybeSpeed === 'number' && Number.isFinite(maybeSpeed)) {
        safeSpeed = maybeSpeed
      }
    }
    safeSpeed = Math.min(Math.max(safeSpeed, 0.5), 2.0)

    // Strip markdown formatting for natural speech output
    const cleanText = text
      .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
      .replace(/[#*_`>|~]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()

    if (!cleanText) return

    stopSpeaking()
    setIsSpeaking(true)

    fetch(`${BACKEND_URL}/tts`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: cleanText.substring(0, 600), language: speakLang, speed: safeSpeed }),
      signal: AbortSignal.timeout(12000),
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.audio_base64) {
          playBase64Audio(data.audio_base64, safeSpeed, activeAudioRef, () => setIsSpeaking(false))
        } else {
          nativeBrowserSpeak(cleanText, speakLang, safeSpeed, utteranceRef, () => setIsSpeaking(false))
        }
      })
      .catch(() => nativeBrowserSpeak(cleanText, speakLang, safeSpeed, utteranceRef, () => setIsSpeaking(false)))
  }, [language, stopSpeaking])

  return {
    isRecording,
    isProcessing,
    isSpeaking,
    transcript,
    error,
    startRecording,
    stopRecording,
    resetTranscript,
    clearError,
    browserSpeak,
    stopSpeaking,
  }
}

// ── Play base64 audio ────────────────────────────────────
function playBase64Audio(base64, speed = 1.0, activeAudioRef, onDone) {
  try {
    const bytes  = atob(base64)
    const buffer = new ArrayBuffer(bytes.length)
    const view   = new Uint8Array(buffer)
    for (let i = 0; i < bytes.length; i++) view[i] = bytes.charCodeAt(i)
    const isWav  = bytes.startsWith('RIFF')
    const blob   = new Blob([buffer], { type: isWav ? 'audio/wav' : 'audio/mpeg' })
    const url    = URL.createObjectURL(blob)
    const audio  = new Audio(url)
    audio.playbackRate = speed
    if (activeAudioRef) activeAudioRef.current = audio
    audio.onended = () => {
      URL.revokeObjectURL(url)
      if (activeAudioRef) activeAudioRef.current = null
      onDone?.()
    }
    audio.onerror = () => {
      URL.revokeObjectURL(url)
      if (activeAudioRef) activeAudioRef.current = null
      onDone?.()
    }
    audio.play().catch(() => {
      URL.revokeObjectURL(url)
      if (activeAudioRef) activeAudioRef.current = null
      onDone?.()
    })
  } catch {
    onDone?.()
  }
}

// ── Native Web Speech synthesis ──────────────────────────
function nativeBrowserSpeak(text, language, speed, utteranceRef, onDone) {
  if (!('speechSynthesis' in window)) {
    onDone?.()
    return
  }
  const langCode = LANG_MAP[language] || 'en-IN'
  const shortLang = langCode.split('-')[0].toLowerCase()
  try {
    if (window.speechSynthesis.speaking || window.speechSynthesis.pending) {
      window.speechSynthesis.cancel()
    }
    const utterance = new SpeechSynthesisUtterance(text.substring(0, 1500))
    utterance.lang = langCode
    utterance.rate = speed

    const voices = window.speechSynthesis.getVoices?.() || []
    const matchedVoice =
      voices.find((v) => v.lang?.toLowerCase() === langCode.toLowerCase()) ||
      voices.find((v) => v.lang?.toLowerCase().startsWith(shortLang))
    if (matchedVoice) utterance.voice = matchedVoice

    utterance.onend = () => {
      if (utteranceRef) utteranceRef.current = null
      onDone?.()
    }
    utterance.onerror = () => {
      if (utteranceRef) utteranceRef.current = null
      onDone?.()
    }
    if (utteranceRef) utteranceRef.current = utterance
    window.speechSynthesis.speak(utterance)
    if (window.speechSynthesis.paused) {
      window.speechSynthesis.resume()
    }
  } catch {
    onDone?.()
  }
}
