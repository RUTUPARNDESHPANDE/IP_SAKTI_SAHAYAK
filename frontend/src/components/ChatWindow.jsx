/**
 * ChatWindow — Central ChatGPT-like conversation interface with soft botanical Ayurveda accents.
 */
import { useState, useRef, useEffect } from 'react'
import MessageBubble from './MessageBubble'
import { useChat } from '../hooks/useChat'
import { useVoice } from '../hooks/useVoice'

// Four exact suggestion cards specified by user:
const SUGGESTION_CARDS = [
  {
    title: 'Can I patent an Ayurvedic medicine?',
    desc: 'Section 3(p) & 3(e) checks, novelty, and inventive step requirements',
    query: 'Can I patent an Ayurvedic medicine or herbal formulation in India? Explain the novelty, inventive step, and Section 3(p) traditional knowledge criteria.',
  },
  {
    title: 'How can I protect traditional knowledge?',
    desc: 'TKDL defensive mechanisms, documentation, and biopiracy prevention',
    query: 'How can I protect Indian traditional medicinal knowledge? Explain the role of TKDL and defensive patent publication against international biopiracy.',
  },
  {
    title: 'What are the patent eligibility rules in India?',
    desc: 'Patentable subject matter, novelty criteria, and exclusions under Section 3',
    query: 'What are the patent eligibility rules under the Patents Act 1970? What can and cannot be patented in India with regard to health and pharmaceuticals?',
  },
  {
    title: 'What is Section 3(p) of the Patents Act?',
    desc: 'Traditional knowledge exclusion criteria and strategies for herbal innovations',
    query: 'What is Section 3(p) of the Patents Act 1970? How does it apply to Ayurvedic formulations, and how can innovators overcome traditional knowledge objections?',
  },
]

export default function ChatWindow({
  language,
  speechSpeed,
  autoPlay,
  initialQuery,
  onOpenClassifier,
}) {
  const [input, setInput] = useState('')
  const { messages, loading, sendMessage } = useChat()
  const { isRecording, transcript, startRecording, stopRecording, browserSpeak } = useVoice(language)
  const bottomRef = useRef(null)
  const textareaRef = useRef(null)

  // Auto-scroll on new messages
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, loading])

  // Fill voice transcript into input
  useEffect(() => {
    if (transcript) {
      setInput(transcript)
      textareaRef.current?.focus()
    }
  }, [transcript])

  // Handle external query (from saved chats or modals)
  useEffect(() => {
    if (initialQuery) {
      handleSend(initialQuery)
    }
  }, [initialQuery])

  // Auto-play voice on assistant response if enabled
  useEffect(() => {
    if (autoPlay && messages.length > 0) {
      const last = messages[messages.length - 1]
      if (last.role === 'assistant' && last.content) {
        browserSpeak(last.content, speechSpeed)
      }
    }
  }, [messages, autoPlay, speechSpeed, browserSpeak])

  const handleSend = (textToSend) => {
    const q = (textToSend || input).trim()
    if (!q || loading) return
    setInput('')
    if (textareaRef.current) {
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

  const autoResize = (e) => {
    e.target.style.height = 'auto'
    e.target.style.height = Math.min(e.target.scrollHeight, 160) + 'px'
  }

  return (
    <div className="relative flex-1 flex flex-col h-full bg-[#FFFFFF] overflow-hidden">
      {/* ── E. SUBTLE BOTANICAL ACCENTS (Maximum 10-12% opacity, never covers text) ── */}
      <div
        className="absolute inset-0 pointer-events-none select-none overflow-hidden z-0"
        style={{ opacity: 0.12 }}
      >
        {/* Left botanical illustration */}
        <svg
          width="180"
          height="320"
          viewBox="0 0 180 320"
          fill="none"
          stroke="#64866B"
          strokeWidth="1.5"
          className="absolute left-2 top-10 flex-shrink-0"
          style={{ width: 180, height: 320 }}
        >
          <path d="M20,310 Q60,180 90,20" stroke="#64866B" strokeWidth="1.8" />
          <path d="M60,90 C35,75 25,105 55,125 C75,115 70,95 60,90 Z" fill="#E7F0E7" stroke="#64866B" />
          <path d="M90,140 C115,125 125,155 95,175 C75,165 80,145 90,140 Z" fill="#E7F0E7" stroke="#64866B" />
          <path d="M50,200 C25,185 15,215 45,235 C65,225 60,205 50,200 Z" fill="#E7F0E7" stroke="#64866B" />
          <path d="M100,250 C125,235 135,265 105,285 C85,275 90,255 100,250 Z" fill="#E7F0E7" stroke="#64866B" />
        </svg>

        {/* Right botanical illustration */}
        <svg
          width="180"
          height="320"
          viewBox="0 0 180 320"
          fill="none"
          stroke="#64866B"
          strokeWidth="1.5"
          className="absolute right-2 top-14 flex-shrink-0"
          style={{ width: 180, height: 320 }}
        >
          <path d="M160,310 Q120,180 90,20" stroke="#64866B" strokeWidth="1.8" />
          <path d="M120,80 C145,65 155,95 125,115 C105,105 110,85 120,80 Z" fill="#E7F0E7" stroke="#64866B" />
          <path d="M90,130 C65,115 55,145 85,165 C105,155 100,135 90,130 Z" fill="#E7F0E7" stroke="#64866B" />
          <path d="M130,190 C155,175 165,205 135,225 C115,215 120,195 130,190 Z" fill="#E7F0E7" stroke="#64866B" />
          <path d="M80,240 C55,225 45,255 75,275 C95,265 90,245 80,240 Z" fill="#E7F0E7" stroke="#64866B" />
        </svg>
      </div>

      {/* ── SCROLLABLE CHAT CONTAINER ── */}
      <div className="relative z-10 flex-1 overflow-y-auto px-4 md:px-8 pt-4 pb-32">
        {messages.length === 0 ? (
          /* ── ChatGPT-LIKE WELCOME HERO ── */
          <div className="max-w-[740px] mx-auto flex flex-col items-center text-center mt-2 md:mt-5 animate-in fade-in duration-300">
            {/* D. Logo should be small, approximately 36-44px */}
            <div
              className="w-10 h-10 rounded-2xl bg-[#E7F0E7] border border-[#C8D9C8] flex items-center justify-center mb-3 shadow-sm flex-shrink-0"
              style={{ width: 40, height: 40, minWidth: 40, minHeight: 40 }}
            >
              <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="#64866B"
                strokeWidth="1.8"
                className="w-5 h-5 flex-shrink-0"
              >
                <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5" />
              </svg>
            </div>

            {/* Welcome Heading (exact text specified by user) */}
            <h1 className="text-xl md:text-2xl font-bold text-[#202820] tracking-tight mb-1.5">
              How can I help you with Intellectual Property today?
            </h1>

            {/* Short Description */}
            <p className="text-xs md:text-sm text-[#737D73] max-w-lg mb-5 leading-relaxed">
              IP-SAKTI Sahayak provides verified regulatory intelligence across Indian Patent Law, TKDL traditional knowledge databases, and the Biological Diversity Act.
            </p>

            {/* Four Attractive Suggestion Cards (exact 4 prompts specified) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 w-full text-left mb-2">
              {SUGGESTION_CARDS.map((card, idx) => (
                <button
                  key={idx}
                  onClick={() => handleSend(card.query)}
                  className="bg-white border border-[#E5EAE3] rounded-2xl p-3.5 text-left shadow-subtle hover:border-[#64866B] hover:shadow-md transition-all cursor-pointer group"
                >
                  <h3 className="text-xs md:text-sm font-semibold text-[#202820] group-hover:text-[#64866B] transition-colors mb-1">
                    {card.title}
                  </h3>
                  <p className="text-[11px] text-[#737D73] leading-snug line-clamp-2">
                    {card.desc}
                  </p>
                </button>
              ))}
            </div>
          </div>
        ) : (
          /* ── ACTIVE CONVERSATION THREAD ── */
          <div className="max-w-[740px] mx-auto pt-2">
            {messages.map((msg, i) => (
              <MessageBubble
                key={i}
                message={msg}
                onSpeak={(text) => browserSpeak(text, speechSpeed)}
              />
            ))}

            {/* Loading Indicator */}
            {loading && (
              <div className="flex items-start gap-3.5 mb-6 animate-in fade-in duration-200">
                <div
                  className="w-8 h-8 rounded-full bg-[#E7F0E7] border border-[#C8D9C8] flex items-center justify-center text-sm flex-shrink-0 mt-0.5"
                  style={{ width: 32, height: 32, minWidth: 32, minHeight: 32 }}
                >
                  <svg
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="#64866B"
                    strokeWidth="2"
                    className="w-4 h-4 flex-shrink-0"
                  >
                    <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5" />
                  </svg>
                </div>
                <div className="bg-[#F7F9F6] border border-[#E5EAE3] rounded-2xl px-5 py-3.5 shadow-sm text-xs text-[#737D73] flex items-center gap-2.5">
                  <div className="flex gap-1.5 items-center">
                    <span className="w-2 h-2 rounded-full bg-[#64866B] animate-bounce" style={{ animationDelay: '0ms' }} />
                    <span className="w-2 h-2 rounded-full bg-[#64866B] animate-bounce" style={{ animationDelay: '150ms' }} />
                    <span className="w-2 h-2 rounded-full bg-[#64866B] animate-bounce" style={{ animationDelay: '300ms' }} />
                  </div>
                  <span className="font-medium text-[#202820]">Searching Patents Act, TKDL &amp; statutory gazettes...</span>
                </div>
              </div>
            )}
            <div ref={bottomRef} />
          </div>
        )}
      </div>

      {/* ── F. CHAT INPUT (Centered, rounded, approximately 700-800px wide) ── */}
      <div className="absolute bottom-0 left-0 right-0 z-20 px-4 pb-4 pt-3 bg-gradient-to-t from-white via-white/95 to-transparent">
        <div
          className="mx-auto flex flex-col items-center"
          style={{ maxWidth: 740, width: '100%' }}
        >
          {/* Voice Recording Notification Banner */}
          {isRecording && (
            <div className="mb-2 px-4 py-1.5 rounded-full bg-[#E7F0E7] border border-[#C8D9C8] text-[#3F5644] text-xs flex items-center gap-2 shadow-sm animate-pulse">
              <span className="w-2 h-2 rounded-full bg-[#64866B]" />
              <span className="font-medium">Listening via Bhashini Speech Recognition... Speak now (Kannada / Hindi / English)</span>
              <button onClick={stopRecording} className="font-bold underline ml-2 text-[#202820]">Stop</button>
            </div>
          )}

          {/* Rounded Input Container */}
          <div className="w-full bg-white border border-[#E5EAE3] rounded-3xl shadow-sm px-3.5 py-2.5 flex items-center gap-2.5 transition-all focus-within:border-[#64866B] focus-within:shadow-md">
            {/* Attachment Button */}
            <button
              onClick={onOpenClassifier}
              className="w-8 h-8 rounded-full flex items-center justify-center text-[#737D73] hover:text-[#202820] hover:bg-[#F7F9F6] transition-colors flex-shrink-0"
              style={{ width: 32, height: 32 }}
              title="Formulation Screener & Prior Art Checker"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-4 h-4 flex-shrink-0">
                <path d="M21.44 11.05l-9.19 9.19a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66l-9.2 9.19a2 2 0 0 1-2.83-2.83l8.49-8.48" />
              </svg>
            </button>

            {/* Microphone Button (Bhashini Voice Input) */}
            <button
              onClick={isRecording ? stopRecording : startRecording}
              className={`w-8 h-8 rounded-full flex items-center justify-center transition-all flex-shrink-0 ${
                isRecording
                  ? 'bg-red-500 text-white animate-pulse'
                  : 'text-[#737D73] hover:text-[#64866B] hover:bg-[#E7F0E7]'
              }`}
              style={{ width: 32, height: 32 }}
              title="Voice Input (Bhashini ASR - English / Kannada / Hindi)"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-4 h-4 flex-shrink-0">
                <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z" />
                <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
                <line x1="12" y1="19" x2="12" y2="23" />
                <line x1="8" y1="23" x2="16" y2="23" />
              </svg>
            </button>

            {/* Textarea */}
            <textarea
              ref={textareaRef}
              value={input}
              onChange={(e) => {
                setInput(e.target.value)
                autoResize(e)
              }}
              onKeyDown={handleKeyDown}
              rows={1}
              placeholder="Ask anything about Ayush patents, traditional knowledge, eligibility..."
              className="flex-1 text-xs md:text-sm text-[#202820] placeholder-[#737D73] bg-transparent resize-none focus:outline-none py-1.5 px-1 max-h-36 leading-relaxed"
            />

            {/* Circular Send Button */}
            <button
              onClick={() => handleSend()}
              disabled={!input.trim() || loading}
              className={`w-8 h-8 rounded-full flex items-center justify-center transition-all flex-shrink-0 ${
                input.trim() && !loading
                  ? 'bg-[#202820] text-white hover:bg-[#64866B]'
                  : 'bg-[#F7F9F6] text-[#737D73] cursor-not-allowed border border-[#E5EAE3]'
              }`}
              style={{ width: 32, height: 32 }}
              title="Send Inquiry"
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className="w-3.5 h-3.5 flex-shrink-0">
                <line x1="12" y1="19" x2="12" y2="5" />
                <polyline points="5 12 12 5 19 12" />
              </svg>
            </button>
          </div>

          {/* Minimal Statutory Disclaimer */}
          <p className="text-[10px] text-[#737D73] mt-2 text-center max-w-xl">
            IP-SAKTI Sahayak deterministically grounds all statements against official government gazettes. Verify with statutory authorities before legal filing.
          </p>
        </div>
      </div>
    </div>
  )
}
