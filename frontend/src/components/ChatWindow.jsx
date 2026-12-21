import React, { useState, useRef, useEffect } from 'react'
import {
  Send,
  Mic,
  MicOff,
  Paperclip,
  Loader2,
  Bot,
  Scale,
  BookOpen,
  ShieldCheck,
  Sparkles,
} from './Icons'
import { useChat } from '../hooks/useChat'
import { useVoice } from '../hooks/useVoice'
import MessageBubble from './MessageBubble'

const STARTER_CARDS = [
  {
    icon: Scale,
    title: 'Can I patent an Ayurvedic herbal formulation?',
    subtitle: 'Check Patent Act eligibility & Section 3(p) boundaries',
    query: 'Can I patent an Ayurvedic herbal formulation in India? Explain Section 3(p) and Section 3(e).',
  },
  {
    icon: ShieldCheck,
    title: 'How does TKDL protect traditional knowledge?',
    subtitle: 'Traditional Knowledge Digital Library & prior-art screening',
    query: 'How can I protect traditional knowledge and prevent biopiracy through TKDL?',
  },
  {
    icon: BookOpen,
    title: 'Patent filing steps & NBA biodiversity rules',
    subtitle: 'Forms 1, 2, 18 & Biological Diversity Act, 2002 compliance',
    query: 'What are the patent filing steps in India and NBA approval process under the Biological Diversity Act?',
  },
  {
    icon: Sparkles,
    title: 'Search Ashwagandha & turmeric patents',
    subtitle: 'Live lookup across IP India, WIPO PATENTSCOPE & Espacenet',
    query: 'Find patents related to Ashwagandha and turmeric medicinal formulations with filing dates and status.',
  },
]

function MortarLeafEmblem({ className = '' }) {
  return (
    <svg
      width="56"
      height="48"
      viewBox="0 0 56 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Subtle botanical leaves */}
      <path
        d="M36 6C42 7 47 12 46 20C40 20 35 15 36 6Z"
        fill="#6FC79E"
        fillOpacity="0.45"
      />
      <path
        d="M44 13C49 14 53 19 52 26C46 26 42 21 44 13Z"
        fill="#2CA582"
        fillOpacity="0.4"
      />
      <path
        d="M15 9C19 7 24 9 25 16C20 17 15 14 15 9Z"
        fill="#5BC094"
        fillOpacity="0.45"
      />
      {/* Pestle */}
      <path
        d="M35 9L27 24"
        stroke="#1C8C6E"
        strokeWidth="4"
        strokeLinecap="round"
      />
      {/* Mortar bowl */}
      <path
        d="M13 24H43C43 32 37 38 30 39H26C19 38 13 32 13 24Z"
        fill="url(#mortarGrad)"
      />
      <rect x="20" y="39" width="16" height="4" rx="2" fill="#136F5B" />
      <defs>
        <linearGradient id="mortarGrad" x1="13" y1="24" x2="43" y2="39" gradientUnits="userSpaceOnUse">
          <stop stopColor="#35B88F" />
          <stop offset="1" stopColor="#0E7B6C" />
        </linearGradient>
      </defs>
    </svg>
  )
}

export default function ChatWindow({
  language,
  speechSpeed,
  autoPlay,
  initialQuery,
  onOpenClassifier,
  onLatestPatents,
}) {
  const [input, setInput] = useState('')
  const [speakingIndex, setSpeakingIndex] = useState(null)
  const { messages, loading, sendMessage } = useChat()
  const {
    isRecording,
    isProcessing,
    isSpeaking,
    transcript,
    error: voiceError,
    startRecording,
    stopRecording,
    resetTranscript,
    clearError,
    browserSpeak,
    stopSpeaking,
  } = useVoice(language)

  const bottomRef = useRef(null)
  const textareaRef = useRef(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, loading])

  // Notify parent when latest assistant message includes verified patent records
  useEffect(() => {
    if (!onLatestPatents || messages.length === 0) return
    const latestAssistant = [...messages].reverse().find((m) => m.role === 'assistant')
    if (latestAssistant && Array.isArray(latestAssistant.patentRecords)) {
      onLatestPatents(latestAssistant.patentRecords)
    }
  }, [messages, onLatestPatents])

  // Continuously sync live speech recognition transcript into the text box
  useEffect(() => {
    if (transcript) {
      setInput(transcript)
      if (textareaRef.current) {
        textareaRef.current.style.height = 'auto'
        textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 140)}px`
        const len = transcript.length
        textareaRef.current.focus()
        textareaRef.current.setSelectionRange(len, len)
      }
    }
  }, [transcript])

  // Handle initialQuery sent from sidebar / quick modals
  useEffect(() => {
    const qText = typeof initialQuery === 'string' ? initialQuery : initialQuery?.text
    if (qText) {
      handleSend(qText)
    }
  }, [initialQuery])

  // Clear speakingIndex when playback completes
  useEffect(() => {
    if (!isSpeaking) {
      setSpeakingIndex(null)
    }
  }, [isSpeaking])

  // Auto-play TTS for latest assistant response if enabled
  useEffect(() => {
    if (autoPlay && messages.length > 0) {
      const idx = messages.length - 1
      const last = messages[idx]
      if (last.role === 'assistant' && last.content) {
        setSpeakingIndex(idx)
        browserSpeak(last.content, language, speechSpeed)
      }
    }
  }, [messages, autoPlay, language, speechSpeed, browserSpeak])

  const handleSend = (textToSend) => {
    const q = (textToSend || input).trim()
    if (!q || loading) return
    stopRecording({ discard: true })
    resetTranscript()
    clearError()
    setInput('')
    if (textareaRef.current) {
      textareaRef.current.value = ''
      textareaRef.current.style.height = 'auto'
    }
    sendMessage(q, language, 'india')
  }

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSend()
    }
  }

  const handleInputChange = (e) => {
    setInput(e.target.value)
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto'
      textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 140)}px`
    }
  }

  return (
    <div className="flex-1 min-h-0 flex flex-col rounded-2xl bg-white border border-[#D7E6EE] shadow-[0_3px_16px_rgba(13,75,110,0.06)] overflow-hidden">
      {/* Top Welcome Banner Card (matching reference screenshot) */}
      <div className="mx-4 mt-3.5 mb-2 px-4 py-3 rounded-xl bg-gradient-to-r from-[#E3F4FB] via-[#EBF7F8] to-[#DCF3EE] border border-[#C3E3ED] flex items-center justify-between gap-3 flex-shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-full bg-gradient-to-br from-[#23A6C2] to-[#0E6D82] text-white flex items-center justify-center flex-shrink-0 shadow-[0_3px_10px_rgba(14,109,130,0.25)]">
            <Bot className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <h2 className="text-[16px] font-bold text-[#0F3C54] leading-tight truncate">
              Welcome to IP SHAKTI SAHAYAK
            </h2>
            <p className="text-[12px] text-[#456B7D] leading-snug mt-0.5 line-clamp-2">
              Ask about Indian Patent Law, Ayurvedic patentability, TKDL, biodiversity regulations, or search patents.
            </p>
          </div>
        </div>
        <MortarLeafEmblem className="hidden sm:block flex-shrink-0" />
      </div>

      {/* Scrollable Chat Thread */}
      <div className="flex-1 overflow-y-auto overflow-x-hidden px-3 sm:px-4 md:px-5 py-3">
        {messages.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center py-6 max-w-2xl mx-auto">
            <p className="text-[13px] font-medium text-[#5A7A8C] mb-4 text-center">
              Select a topic below or ask a question in English, ಕನ್ನಡ, or हिन्दी
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 w-full">
              {STARTER_CARDS.map((card, i) => {
                const Icon = card.icon
                return (
                  <button
                    key={i}
                    type="button"
                    onClick={() => handleSend(card.query)}
                    className="group text-left p-3.5 rounded-xl border border-[#DCE8EE] bg-[#F9FCFE] hover:bg-[#EAF6FB] hover:border-[#74BDD1] transition-all shadow-[0_1px_4px_rgba(13,75,110,0.03)] cursor-pointer flex items-start gap-3"
                  >
                    <div className="w-8 h-8 rounded-lg bg-[#DFF1E8] text-[#146D53] flex items-center justify-center flex-shrink-0 group-hover:bg-[#0E6D82] group-hover:text-white transition-colors">
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-[13px] font-semibold text-[#133245] leading-snug">
                        {card.title}
                      </div>
                      <div className="text-[11.5px] text-[#5B7A8C] mt-0.5 leading-snug">
                        {card.subtitle}
                      </div>
                    </div>
                  </button>
                )
              })}
            </div>
          </div>
        ) : (
          <div className="max-w-4xl mx-auto">
            {messages.map((msg, i) => (
              <MessageBubble
                key={i}
                message={msg}
                isSpeaking={isSpeaking && speakingIndex === i}
                onSpeak={(text) => {
                  if (isSpeaking && speakingIndex === i) {
                    stopSpeaking()
                    setSpeakingIndex(null)
                  } else {
                    setSpeakingIndex(i)
                    browserSpeak(text, language, speechSpeed)
                  }
                }}
              />
            ))}

            {loading && (
              <div className="flex items-start gap-2.5 mb-5">
                <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-[#23A6C2] to-[#0E6D82] text-white flex items-center justify-center flex-shrink-0 shadow-sm">
                  <Bot className="w-4 h-4" />
                </div>
                <div className="inline-flex items-center gap-2.5 px-4 py-3 rounded-2xl rounded-tl-sm bg-white border border-[#DCE8EE] shadow-sm text-[13.5px] text-[#456B7D]">
                  <span className="flex gap-1">
                    <span className="w-2 h-2 rounded-full bg-[#0E6D82] animate-bounce" style={{ animationDelay: '0ms' }} />
                    <span className="w-2 h-2 rounded-full bg-[#0E6D82] animate-bounce" style={{ animationDelay: '150ms' }} />
                    <span className="w-2 h-2 rounded-full bg-[#0E6D82] animate-bounce" style={{ animationDelay: '300ms' }} />
                  </span>
                  <span>Analyzing Indian Patent Law, TKDL &amp; Live Patent Databases...</span>
                </div>
              </div>
            )}

            <div ref={bottomRef} />
          </div>
        )}
      </div>

      {/* Bottom Input Area */}
      <div className="px-4 py-3 bg-[#F6FAFC] border-t border-[#E5EFF5] flex-shrink-0">
        {isRecording && (
          <div className="mb-2 flex items-center justify-center">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#FFF1F2] border border-[#FECDD3] text-[12px] font-medium text-[#BE123C]">
              <span className="w-2 h-2 rounded-full bg-[#E11D48] animate-ping" />
              <span>Listening live... Speak clearly ({language === 'kn' ? 'ಕನ್ನಡ' : language === 'hi' ? 'हिन्दी' : 'English'})</span>
              <button
                type="button"
                onClick={stopRecording}
                className="underline font-semibold ml-1 cursor-pointer"
              >
                Stop
              </button>
            </div>
          </div>
        )}

        {isProcessing && (
          <div className="mb-2 flex items-center justify-center">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#E8F4FA] border border-[#BCE0EF] text-[12px] font-medium text-[#0E6D82]">
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
              <span>Transcribing audio via Bhashini ASR...</span>
            </div>
          </div>
        )}

        {voiceError && (
          <div className="mb-2 flex items-center justify-center">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#FFF2F2] border border-[#F5C6C6] text-[12px] text-[#9B2C2C]">
              <span>{voiceError}</span>
            </div>
          </div>
        )}

        <div className="flex items-center gap-2 rounded-2xl bg-white border border-[#CEE0EA] px-3 py-2 shadow-[0_2px_10px_rgba(13,75,110,0.06)] focus-within:border-[#0E6D82] focus-within:ring-2 focus-within:ring-[#0E6D82]/15 transition-all">
          {/* Attachment / Screener */}
          <button
            type="button"
            onClick={onOpenClassifier}
            className="p-2 rounded-xl text-[#5D7C8E] hover:text-[#0E6D82] hover:bg-[#EEF6FA] transition-colors flex-shrink-0 cursor-pointer"
            title="Assess Ayurvedic formulation patentability"
            aria-label="Open Formulation Screener"
          >
            <Paperclip className="w-4 h-4" />
          </button>

          <span className="h-5 w-px bg-[#DDE9F0] flex-shrink-0" />

          {/* Textarea */}
          <textarea
            ref={textareaRef}
            rows={1}
            value={input}
            onChange={handleInputChange}
            onKeyDown={handleKeyDown}
            placeholder={
              language === 'kn'
                ? 'ಪೇಟೆಂಟ್‌ಗಳು, ಆಯುರ್ವೇದ ಸೂತ್ರೀಕರಣಗಳು, ಕಾನೂನು ನಿಬಂಧನೆಗಳ ಬಗ್ಗೆ ಕೇಳಿ...'
                : language === 'hi'
                ? 'पेटेंट, आयुर्वेदिक योगों और कानूनी प्रावधानों के बारे में कुछ भी पूछें...'
                : 'Ask anything about patents, Ayurvedic formulations, legal provisions...'
            }
            className="flex-1 bg-transparent border-0 outline-none resize-none text-[14px] text-[#142B3B] placeholder-[#7C97A7] leading-relaxed py-1 px-1 max-h-[140px]"
          />

          {/* Live Voice Input Mic */}
          <button
            type="button"
            onClick={() => (isRecording ? stopRecording() : startRecording(input))}
            disabled={isProcessing}
            className={`w-9 h-9 rounded-full flex items-center justify-center transition-all flex-shrink-0 cursor-pointer ${
              isRecording
                ? 'bg-[#EF4444] text-white animate-pulse shadow-[0_0_0_4px_rgba(239,68,68,0.2)]'
                : 'bg-[#E5F4EE] text-[#147C63] hover:bg-[#D0ECE1]'
            }`}
            title={isRecording ? 'Stop voice input' : 'Start live voice dictation'}
            aria-label={isRecording ? 'Stop voice input' : 'Start live voice dictation'}
          >
            {isRecording ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
          </button>

          {/* Send Button */}
          <button
            type="button"
            onClick={() => handleSend()}
            disabled={!input.trim() || loading}
            className={`w-9 h-9 rounded-full flex items-center justify-center transition-all flex-shrink-0 ${
              input.trim() && !loading
                ? 'bg-[#0B687D] text-white hover:bg-[#085364] shadow-sm cursor-pointer'
                : 'bg-[#E7F0F5] text-[#8FA8B8] cursor-not-allowed'
            }`}
            title="Send message"
            aria-label="Send message"
          >
            <Send className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  )
}
