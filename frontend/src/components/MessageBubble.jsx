/**
 * MessageBubble — renders conversation messages with clean ChatGPT-like cards,
 * readable formatting, legal source citations, and TTS audio playback.
 */
import { useState } from 'react'

function renderMarkdown(text) {
  if (!text) return null

  const lines = text.split('\n')
  const elements = []
  let i = 0
  let key = 0

  while (i < lines.length) {
    const line = lines[i]

    // Headers
    if (line.startsWith('## ')) {
      elements.push(
        <h3 key={key++} className="text-base font-bold text-[#202820] mb-2 mt-4 first:mt-0 tracking-tight">
          {line.slice(3)}
        </h3>
      )
    } else if (line.startsWith('### ') || line.startsWith('#### ')) {
      const txt = line.replace(/^#{3,4}\s+/, '')
      elements.push(
        <h4 key={key++} className="text-sm font-semibold text-[#202820] mb-1.5 mt-3">
          {txt}
        </h4>
      )
    } else if (line.startsWith('# ')) {
      elements.push(
        <h2 key={key++} className="text-lg font-bold text-[#202820] mb-2 mt-3">
          {line.slice(2)}
        </h2>
      )
    }
    // Code blocks
    else if (line.startsWith('```')) {
      const codeLines = []
      i++
      while (i < lines.length && !lines[i].startsWith('```')) {
        codeLines.push(lines[i])
        i++
      }
      elements.push(
        <pre key={key++} className="rounded-xl p-3 my-3 overflow-x-auto text-xs bg-[#202820] text-[#E7F0E7] font-mono leading-relaxed">
          <code>{codeLines.join('\n')}</code>
        </pre>
      )
    }
    // Horizontal rule
    else if (line === '---') {
      elements.push(<hr key={key++} className="border-[#E5EAE3] my-3" />)
    }
    // Blockquote / Statutory note
    else if (line.startsWith('> ')) {
      elements.push(
        <blockquote key={key++} className="border-l-2 border-[#64866B] pl-3.5 my-2.5 italic text-xs text-[#737D73] bg-[#F7F9F6] py-1.5 rounded-r-lg">
          {inlineMarkdown(line.slice(2))}
        </blockquote>
      )
    }
    // Lists
    else if (line.match(/^[-•]\s+/) || line.match(/^\d+\.\s+/)) {
      const listItems = []
      const isOrdered = line.match(/^\d+\./)
      while (i < lines.length && (lines[i].match(/^[-•]\s+/) || lines[i].match(/^\d+\.\s+/))) {
        const content = lines[i].replace(/^[-•]\s+/, '').replace(/^\d+\.\s+/, '')
        listItems.push(
          <li key={i} className="text-sm mb-1 text-[#202820] leading-relaxed">
            {inlineMarkdown(content)}
          </li>
        )
        i++
      }
      elements.push(
        isOrdered ? (
          <ol key={key++} className="ml-5 mb-2.5 space-y-1 list-decimal text-[#202820]">
            {listItems}
          </ol>
        ) : (
          <ul key={key++} className="ml-5 mb-2.5 space-y-1 list-disc text-[#202820]">
            {listItems}
          </ul>
        )
      )
      continue
    }
    // Empty line
    else if (!line.trim()) {
      elements.push(<div key={key++} className="h-2" />)
    }
    // Normal paragraph
    else {
      elements.push(
        <p key={key++} className="text-sm mb-2 text-[#202820] leading-relaxed">
          {inlineMarkdown(line)}
        </p>
      )
    }
    i++
  }

  return elements
}

function inlineMarkdown(text) {
  const parts = []
  const regex = /(\*\*\*.*?\*\*\*|\*\*.*?\*\*|\*.*?\*|`[^`]+`|\[([^\]]+)\]\(([^)]+)\))/g
  let lastIndex = 0
  let match

  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIndex) parts.push(text.slice(lastIndex, match.index))

    const full = match[0]
    if (full.startsWith('***'))
      parts.push(<strong key={match.index}><em>{full.slice(3, -3)}</em></strong>)
    else if (full.startsWith('**'))
      parts.push(<strong key={match.index} className="font-semibold text-[#202820]">{full.slice(2, -2)}</strong>)
    else if (full.startsWith('*'))
      parts.push(<em key={match.index} className="text-[#202820]">{full.slice(1, -1)}</em>)
    else if (full.startsWith('`'))
      parts.push(
        <code key={match.index} className="px-1.5 py-0.5 rounded text-xs bg-[#E7F0E7] text-[#3F5644] font-mono">
          {full.slice(1, -1)}
        </code>
      )
    else if (full.startsWith('['))
      parts.push(
        <a key={match.index} href={match[3]} target="_blank" rel="noopener noreferrer" className="text-[#64866B] font-semibold underline hover:text-[#537259]">
          {match[2]}
        </a>
      )

    lastIndex = match.index + full.length
  }

  if (lastIndex < text.length) parts.push(text.slice(lastIndex))
  return parts.length === 1 && typeof parts[0] === 'string' ? parts[0] : <>{parts}</>
}

export default function MessageBubble({ message, onSpeak }) {
  const [copied, setCopied] = useState(false)
  const [expandedPatents, setExpandedPatents] = useState(false)
  const { role, content, citations, patentRecords, officialPortals, ts } = message

  const timeStr = ts
    ? new Date(ts).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true })
    : ''

  const handleCopy = async () => {
    await navigator.clipboard.writeText(content)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  // User Message on the RIGHT
  if (role === 'user') {
    return (
      <div className="flex justify-end mb-6 animate-in fade-in duration-200">
        <div className="max-w-[78%] rounded-2xl rounded-tr-sm bg-[#F7F9F6] border border-[#E5EAE3] text-[#202820] px-5 py-3.5 shadow-sm">
          <p className="text-sm leading-relaxed whitespace-pre-wrap">{content}</p>
          <div className="text-[10px] text-[#737D73] text-right mt-1.5">{timeStr}</div>
        </div>
      </div>
    )
  }

  // Error Message
  if (role === 'error') {
    return (
      <div className="flex justify-center mb-6">
        <div className="text-xs px-4 py-3 rounded-2xl bg-red-50 border border-red-200 text-red-700 flex items-center gap-2">
          <span>⚠️</span>
          <span>{content}</span>
        </div>
      </div>
    )
  }

  // AI Assistant Message on the LEFT
  return (
    <div className="flex items-start gap-3.5 mb-8 animate-in fade-in duration-200">
      {/* Bot Emblem Icon */}
      <div
        className="w-8 h-8 rounded-full bg-[#E7F0E7] border border-[#C8D9C8] flex items-center justify-center text-sm flex-shrink-0 mt-0.5 shadow-sm"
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

      <div className="flex-1 max-w-[85%] bg-white border border-[#E5EAE3] rounded-2xl p-5 shadow-sm">
        {/* Answer Content */}
        <div className="text-sm leading-relaxed text-[#202820]">{renderMarkdown(content)}</div>

        {/* Verified Patent Records Cards (Phase 4 & Phase 13) */}
        {patentRecords && patentRecords.length > 0 && (
          <div className="mt-4 pt-4 border-t border-[#E5EAE3]">
            <div className="flex items-center justify-between mb-2.5">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#3F5644] flex items-center gap-1.5">
                <span>📑</span> Verified Patent Records ({patentRecords.length})
              </span>
              <button
                onClick={() => setExpandedPatents(!expandedPatents)}
                className="text-xs text-[#64866B] font-semibold hover:underline cursor-pointer"
              >
                {expandedPatents ? 'Hide Details ▲' : 'Show Details ▼'}
              </button>
            </div>

            <div className="space-y-2.5">
              {patentRecords.map((p, idx) => (
                <div
                  key={idx}
                  className="bg-[#F7F9F6] border border-[#E5EAE3] rounded-xl p-3 text-xs space-y-1.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="font-bold text-[#202820]">{p.title}</span>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[#E7F0E7] text-[#3F5644] border border-[#C8D9C8] flex-shrink-0">
                      {p.status}
                    </span>
                  </div>

                  <div className="flex flex-wrap gap-x-4 gap-y-1 text-[#737D73]">
                    <div><span className="font-medium text-[#202820]">Pub No:</span> <code className="bg-white px-1 py-0.5 rounded text-[11px] text-[#202820] font-mono">{p.publication_number}</code></div>
                    <div><span className="font-medium text-[#202820]">Jurisdiction:</span> {p.jurisdiction}</div>
                    <div><span className="font-medium text-[#202820]">Filing:</span> {p.filing_date || 'N/A'}</div>
                    {p.grant_date && <div><span className="font-medium text-[#202820]">Grant:</span> {p.grant_date}</div>}
                  </div>

                  {expandedPatents && (
                    <div className="pt-2 border-t border-[#E5EAE3] space-y-1.5 text-[#202820]">
                      <div><span className="font-medium text-[#737D73]">Inventor(s):</span> {p.inventors?.join(', ') || 'Not specified'}</div>
                      <div><span className="font-medium text-[#737D73]">Applicant:</span> {p.applicant}</div>
                      <div><span className="font-medium text-[#737D73]">Estimated Expiry:</span> {p.estimated_expiration_date || 'N/A'}</div>
                      <div className="text-[11px] text-[#737D73] italic">{p.expiry_disclaimer}</div>
                    </div>
                  )}

                  <div className="pt-2 flex flex-wrap gap-2 items-center">
                    {p.official_record_link && (
                      <a
                        href={p.official_record_link}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#64866B] hover:underline"
                      >
                        <span>📄 Official Record ↗</span>
                      </a>
                    )}
                    {p.inpass_search_link && (
                      <a
                        href={p.inpass_search_link}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[11px] text-[#737D73] hover:text-[#202820] hover:underline"
                      >
                        <span>🏛️ IP India InPASS ↗</span>
                      </a>
                    )}
                    {p.patentscope_search_link && (
                      <a
                        href={p.patentscope_search_link}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[11px] text-[#737D73] hover:text-[#202820] hover:underline"
                      >
                        <span>🌐 WIPO PATENTSCOPE ↗</span>
                      </a>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Official Portal Quick Search Links */}
        {officialPortals && Object.keys(officialPortals).length > 0 && (
          <div className="mt-3 pt-3 border-t border-[#E5EAE3] flex flex-wrap gap-2 items-center text-xs">
            <span className="text-[10px] font-bold uppercase tracking-wider text-[#737D73]">
              Verify on Official Portals:
            </span>
            {Object.entries(officialPortals).map(([name, url], idx) => (
              <a
                key={idx}
                href={url}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[11px] px-2 py-0.5 rounded-lg bg-[#F7F9F6] border border-[#E5EAE3] text-[#3F5644] hover:border-[#64866B] hover:text-[#202820] transition-colors"
              >
                {name} ↗
              </a>
            ))}
          </div>
        )}

        {/* Legal Source Citations below AI answer */}
        {citations && citations.length > 0 && (
          <div className="mt-4 pt-3.5 border-t border-[#E5EAE3] flex flex-wrap gap-2 items-center">
            <span className="text-[10px] font-bold uppercase tracking-wider text-[#737D73] flex items-center gap-1">
              <span>📜</span> Legal Sources:
            </span>
            {citations.map((c, i) => {
              const title = typeof c === 'string' ? c : c.title || 'Statutory Source'
              return (
                <span
                  key={i}
                  className="inline-flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-full bg-[#E7F0E7] text-[#3F5644] border border-[#C8D9C8] font-medium"
                >
                  <span className="text-[#64866B] font-bold">§</span>
                  <span>{title}</span>
                </span>
              )
            })}
          </div>
        )}

        {/* Footer Actions (Listen via Bhashini & Copy) */}
        <div className="mt-4 pt-3 border-t border-[#E5EAE3] flex items-center justify-between text-xs text-[#737D73]">
          <div className="flex items-center gap-2">
            <button
              onClick={() => onSpeak?.(content)}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg hover:bg-[#F7F9F6] text-[#202820] font-medium transition-colors border border-transparent hover:border-[#E5EAE3]"
              title="Listen with voice synthesis (Bhashini TTS)"
            >
              <span>🔊</span> Listen
            </button>
            <button
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg hover:bg-[#F7F9F6] text-[#202820] font-medium transition-colors border border-transparent hover:border-[#E5EAE3]"
            >
              {copied ? '✓ Copied' : '📋 Copy'}
            </button>
          </div>
          <span className="text-[11px] text-[#737D73]">{timeStr}</span>
        </div>
      </div>
    </div>
  )
}
