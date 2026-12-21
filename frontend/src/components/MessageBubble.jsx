import React, { useState } from 'react'
import {
  Volume2,
  Copy,
  Check,
  CheckCircle2,
  AlertCircle,
  ExternalLink,
  FileText,
  Scale,
  ChevronDown,
  ChevronUp,
  User,
  Bot,
  ThumbsUp,
  ThumbsDown,
} from './Icons'

/**
 * Render headings, paragraphs, bullet lists (with check/circle styling matching the UI mockup),
 * tables, and inline markdown without mutating any legal/patent text.
 */
function renderMarkdown(text) {
  if (!text) return null
  const lines = text.split('\n')
  const elements = []
  let listItems = []
  let listIsPositive = false
  let tableRows = []

  const flushList = (key) => {
    if (listItems.length > 0) {
      elements.push(
        <ul key={`list-${key}`} className="my-2 space-y-2 pl-1">
          {listItems.map((item, i) => (
            <li key={i} className="flex items-start gap-2.5 text-[14px] leading-relaxed text-[#1A2F3D]">
              {listIsPositive ? (
                <span className="mt-0.5 flex-shrink-0 w-4 h-4 rounded-full bg-[#1C8E61] text-white flex items-center justify-center">
                  <Check className="w-2.5 h-2.5 stroke-[3]" />
                </span>
              ) : (
                <span className="mt-[7px] w-2 h-2 rounded-full bg-[#177E72] ring-2 ring-[#CFEAE3] flex-shrink-0" />
              )}
              <span className="flex-1">{inlineMarkdown(item)}</span>
            </li>
          ))}
        </ul>
      )
      listItems = []
    }
  }

  const flushTable = (key) => {
    if (tableRows.length > 0) {
      elements.push(
        <div key={`tbl-${key}`} className="my-3 overflow-x-auto rounded-lg border border-[#DCE8EE]">
          <table className="w-full text-[13px] border-collapse">
            <tbody>
              {tableRows.map((row, ri) => (
                <tr key={ri} className={ri === 0 ? 'bg-[#E5F2F0] font-semibold text-[#13463A]' : 'border-t border-[#DCE8EE] hover:bg-[#F7FBFD]'}>
                  {row.map((cell, ci) => (
                    <td key={ci} className="px-3 py-2 text-[#1A2F3D]">{inlineMarkdown(cell)}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )
      tableRows = []
    }
  }

  const renderSectionStrip = (title, key) => (
    <div
      key={`strip-${key}`}
      className="mt-3.5 mb-2 first:mt-0 px-3 py-1.5 rounded-lg bg-[#DFF1E8] border border-[#C6E5D6] text-[14px] font-semibold text-[#144A34]"
    >
      {inlineMarkdown(title)}
    </div>
  )

  lines.forEach((raw, idx) => {
    const line = raw.trim()

    if (line.startsWith('|') && line.endsWith('|')) {
      flushList(idx)
      if (!line.replace(/[|\-\s:]/g, '')) return
      const cells = line.split('|').slice(1, -1).map((c) => c.trim())
      tableRows.push(cells)
      return
    } else {
      flushTable(idx)
    }

    if (line.startsWith('## ')) {
      flushList(idx)
      const heading = line.slice(3)
      listIsPositive = /implication|takeaway|benefit|key point|eligibility|recommendation/i.test(heading)
      elements.push(renderSectionStrip(heading, idx))
    } else if (line.startsWith('### ') || line.startsWith('#### ')) {
      flushList(idx)
      const heading = line.replace(/^#+\s*/, '')
      listIsPositive = /implication|takeaway|benefit|key point|eligibility|recommendation/i.test(heading)
      elements.push(renderSectionStrip(heading, idx))
    } else if (line.startsWith('# ')) {
      flushList(idx)
      const heading = line.slice(2)
      listIsPositive = false
      elements.push(
        <h2 key={`h1-${idx}`} className="text-[16px] font-bold text-[#0F3C54] mt-3 mb-1.5 first:mt-0">
          {heading}
        </h2>
      )
    } else if (/^\*\*[^*]+:\*\*$/.test(line)) {
      // Standalone bold header like "**Key Provisions:**" gets the signature mint-green strip
      flushList(idx)
      const heading = line.replace(/^\*\*|\*\*$/g, '')
      listIsPositive = /implication|takeaway|benefit|key point|eligibility|recommendation/i.test(heading)
      elements.push(renderSectionStrip(heading, idx))
    } else if (/^[-*•✅]\s+/.test(line)) {
      if (line.startsWith('✅')) listIsPositive = true
      listItems.push(line.replace(/^[-*•✅]\s+/, ''))
    } else if (/^\d+\.\s+/.test(line)) {
      listItems.push(line.replace(/^\d+\.\s+/, ''))
    } else if (line === '') {
      flushList(idx)
    } else {
      flushList(idx)
      listIsPositive = false
      elements.push(
        <p key={`p-${idx}`} className="text-[14px] text-[#1A2F3D] leading-[1.65] my-1.5">
          {inlineMarkdown(line)}
        </p>
      )
    }
  })

  flushList('end')
  flushTable('end')
  return elements
}

function inlineMarkdown(text) {
  if (!text) return null
  const parts = text.split(/(\*\*.*?\*\*|\[[^\]]+\]\([^)]+\)|`[^`]+`)/g)
  return parts.map((part, i) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return <strong key={i} className="font-semibold text-[#112A3A]">{part.slice(2, -2)}</strong>
    }
    const linkMatch = part.match(/^\[([^\]]+)\]\(([^)]+)\)$/)
    if (linkMatch) {
      return (
        <a
          key={i}
          href={linkMatch[2]}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 text-[#0E6D82] hover:text-[#094A5A] underline underline-offset-2 font-medium"
        >
          <span>{linkMatch[1]}</span>
          <ExternalLink className="w-3 h-3 inline" />
        </a>
      )
    }
    if (part.startsWith('`') && part.endsWith('`')) {
      return (
        <code key={i} className="px-1.5 py-0.5 rounded bg-[#EAF3F7] text-[#0D4B6E] font-mono text-[12px]">
          {part.slice(1, -1)}
        </code>
      )
    }
    return part
  })
}

function formatTimestamp(ts) {
  if (!ts) return ''
  if (typeof ts === 'number') {
    return new Date(ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
  }
  return String(ts)
}

export default function MessageBubble({ message, onSpeak, isSpeaking = false }) {
  const [copied, setCopied] = useState(false)
  const [expandedPatents, setExpandedPatents] = useState({})
  const [feedback, setFeedback] = useState(null)

  const handleCopy = () => {
    navigator.clipboard.writeText(message.content || '')
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const togglePatent = (idx) => {
    setExpandedPatents((prev) => ({ ...prev, [idx]: !prev[idx] }))
  }

  if (message.role === 'user') {
    return (
      <div className="flex items-start justify-end gap-2.5 mb-5">
        <div className="max-w-[78%] min-w-0 break-words rounded-2xl rounded-tr-sm bg-[#D3ECFA] border border-[#B9DEF3] px-4 py-3 text-[#142B3B] text-[14px] leading-relaxed shadow-[0_2px_8px_rgba(14,109,130,0.06)]">
          <div className="whitespace-pre-wrap">{message.content}</div>
          {message.ts && (
            <div className="text-[11px] text-[#53748A] text-right mt-1.5 font-medium">
              {formatTimestamp(message.ts)}
            </div>
          )}
        </div>
        <div
          className="w-8 h-8 rounded-full bg-[#E6F4FC] border border-[#B8DEF2] text-[#0E6D82] flex items-center justify-center flex-shrink-0 mt-0.5 shadow-sm"
          aria-hidden="true"
        >
          <User className="w-4 h-4" />
        </div>
      </div>
    )
  }

  if (message.role === 'error') {
    return (
      <div className="flex justify-start mb-5">
        <div className="max-w-[85%] rounded-2xl px-4 py-3 bg-[#FFF2F2] border border-[#F3C5C5] flex items-start gap-2.5 text-[#9B2C2C] text-[14px]">
          <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
          <span>{message.content}</span>
        </div>
      </div>
    )
  }

  const patentRecords = message.patentRecords || []
  const citations = message.citations || []

  return (
    <div className="flex items-start gap-2.5 mb-6 group">
      {/* Assistant Robot Avatar */}
      <div
        className="w-8 h-8 rounded-xl bg-gradient-to-br from-[#23A6C2] to-[#0E6D82] text-white flex items-center justify-center flex-shrink-0 mt-0.5 shadow-[0_2px_8px_rgba(14,109,130,0.22)]"
        aria-hidden="true"
      >
        <Bot className="w-4 h-4" />
      </div>

      <div className="flex-1 min-w-0 max-w-[90%] break-words rounded-2xl rounded-tl-sm bg-white border border-[#DCE8EE] px-4 sm:px-5 py-4 shadow-[0_2px_10px_rgba(13,75,110,0.05)]">
        {/* Main AI / RAG Answer */}
        <div>{renderMarkdown(message.content)}</div>

        {/* Live Patent Records Cards */}
        {patentRecords.length > 0 && (
          <div className="mt-4 pt-3 border-t border-[#E6EFF4] space-y-2.5">
            <div className="flex items-center gap-1.5 text-[12px] font-bold uppercase tracking-wider text-[#0E6D82]">
              <Scale className="w-3.5 h-3.5 text-[#0E6D82]" />
              Verified Patent Records ({patentRecords.length})
            </div>

            {patentRecords.map((rec, i) => {
              const isOpen = !!expandedPatents[i]
              return (
                <div key={i} className="rounded-xl border border-[#DCE8EE] bg-[#F7FBFD] overflow-hidden">
                  <button
                    type="button"
                    onClick={() => togglePatent(i)}
                    className="w-full px-3.5 py-2.5 flex items-start justify-between gap-2 text-left hover:bg-[#EDF6FA] transition-colors cursor-pointer"
                  >
                    <div className="min-w-0">
                      <div className="text-[13.5px] font-semibold text-[#132E3E] leading-snug">
                        {rec.title}
                      </div>
                      <div className="flex flex-wrap items-center gap-2 mt-1 text-[11.5px] text-[#557082]">
                        <span className="font-mono font-medium text-[#0E6D82]">
                          {rec.publication_number}
                        </span>
                        <span>•</span>
                        <span>{rec.jurisdiction}</span>
                        <span>•</span>
                        <span className="px-1.5 py-0.5 rounded bg-[#DFF1E8] text-[#144A34] font-medium">
                          {rec.status}
                        </span>
                      </div>
                    </div>
                    <span className="text-[#557082] mt-1 flex-shrink-0">
                      {isOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                    </span>
                  </button>

                  {isOpen && (
                    <div className="px-3.5 pb-3 pt-2 border-t border-[#E6EFF4] text-[12.5px] text-[#223B4B] space-y-1.5 bg-white">
                      <div><strong>Filing Date:</strong> {rec.filing_date}</div>
                      <div><strong>Grant Date:</strong> {rec.grant_date}</div>
                      <div><strong>Inventors:</strong> {(rec.inventors || []).join(', ')}</div>
                      <div><strong>Applicant:</strong> {rec.applicant}</div>
                      <div>
                        <strong>Est. Expiry:</strong> {rec.estimated_expiration_date}{' '}
                        <span className="text-[11px] text-[#647D8D]">({rec.expiry_disclaimer})</span>
                      </div>
                      <div className="flex flex-wrap gap-3 pt-1.5">
                        {rec.official_record_link && (
                          <a
                            href={rec.official_record_link}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-[#0E6D82] hover:underline font-medium"
                          >
                            Official Record <ExternalLink className="w-3 h-3" />
                          </a>
                        )}
                        {rec.inpass_search_link && (
                          <a
                            href={rec.inpass_search_link}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-[#0E6D82] hover:underline font-medium"
                          >
                            IP India InPASS <ExternalLink className="w-3 h-3" />
                          </a>
                        )}
                        {rec.patentscope_search_link && (
                          <a
                            href={rec.patentscope_search_link}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-[#0E6D82] hover:underline font-medium"
                          >
                            WIPO PATENTSCOPE <ExternalLink className="w-3 h-3" />
                          </a>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        )}

        {/* Official Portals */}
        {message.officialPortals && Object.keys(message.officialPortals).length > 0 && (
          <div className="mt-3 p-3 rounded-xl bg-[#F3FAFC] border border-[#D4E7EF] text-[12px] text-[#4E697A]">
            <div className="font-semibold text-[#133346] mb-1">Official Databases Referenced:</div>
            <div className="flex flex-wrap gap-x-4 gap-y-1">
              {Object.entries(message.officialPortals).map(([name, url]) => (
                <a
                  key={name}
                  href={url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-[#0E6D82] hover:underline font-medium"
                >
                  {name.replace(/_/g, ' ')} <ExternalLink className="w-2.5 h-2.5" />
                </a>
              ))}
            </div>
          </div>
        )}

        {/* References / Citations matching mockup bordered document links */}
        {citations.length > 0 && (
          <div className="mt-4">
            <div className="px-3 py-1.5 rounded-lg bg-[#DFF1E8] border border-[#C6E5D6] text-[13.5px] font-semibold text-[#144A34] mb-2">
              References:
            </div>
            <div className="space-y-1.5">
              {citations.map((c, i) => {
                const baseTitle = c.title || c.source || c.name || c.url || 'Official Reference'
                const label = `${baseTitle}${c.section && c.section !== 'General' ? ` — ${c.section}` : ''}`
                if (c.url) {
                  return (
                    <a
                      key={i}
                      href={c.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg border border-[#D5E4EC] bg-[#FAFCFE] hover:bg-[#EDF6FA] hover:border-[#A9CDDE] transition-colors text-[12.5px] text-[#0E6D82] font-medium"
                    >
                      <span className="flex items-center gap-2 min-w-0">
                        <FileText className="w-3.5 h-3.5 flex-shrink-0 text-[#4B7990]" />
                        <span className="truncate underline underline-offset-2">{label}</span>
                      </span>
                      <ExternalLink className="w-3.5 h-3.5 flex-shrink-0 text-[#4B7990]" />
                    </a>
                  )
                }
                return (
                  <div
                    key={i}
                    className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg border border-[#D5E4EC] bg-[#FAFCFE] text-[12.5px] text-[#284759]"
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <FileText className="w-3.5 h-3.5 flex-shrink-0 text-[#4B7990]" />
                      <span className="truncate">{label}</span>
                    </span>
                    <CheckCircle2 className="w-3.5 h-3.5 flex-shrink-0 text-[#1C8E61]" />
                  </div>
                )
              })}
            </div>
          </div>
        )}

        {/* Footer: Timestamp + Actions */}
        <div className="mt-3 pt-2.5 border-t border-[#EEF4F7] flex items-center justify-between gap-3">
          <span className="text-[11px] text-[#708898] font-medium">
            {formatTimestamp(message.ts)}
          </span>

          <div className="flex items-center gap-1.5">
            {onSpeak && (
              <button
                type="button"
                onClick={() => onSpeak(message.content)}
                className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11.5px] font-medium transition-colors cursor-pointer ${
                  isSpeaking
                    ? 'bg-[#E4F4FA] text-[#0E6D82] border border-[#BCE0EF]'
                    : 'text-[#5A7586] hover:text-[#0E6D82] hover:bg-[#EEF6FA]'
                }`}
                title={isSpeaking ? 'Stop reading aloud' : 'Read aloud'}
              >
                <Volume2 className={`w-3.5 h-3.5 ${isSpeaking ? 'animate-pulse text-[#0E6D82]' : ''}`} />
                {isSpeaking ? 'Stop' : 'Listen'}
              </button>
            )}
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11.5px] font-medium text-[#5A7586] hover:text-[#0E6D82] hover:bg-[#EEF6FA] transition-colors cursor-pointer"
              title="Copy response"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-[#1C8E61]" /> : <Copy className="w-3.5 h-3.5" />}
              {copied ? 'Copied' : 'Copy'}
            </button>
            <button
              type="button"
              onClick={() => setFeedback(feedback === 'up' ? null : 'up')}
              className={`p-1 rounded-md transition-colors cursor-pointer ${
                feedback === 'up' ? 'text-[#1C8E61] bg-[#E5F6EE]' : 'text-[#768F9F] hover:text-[#0E6D82] hover:bg-[#EEF6FA]'
              }`}
              title="Helpful response"
              aria-label="Helpful response"
            >
              <ThumbsUp className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setFeedback(feedback === 'down' ? null : 'down')}
              className={`p-1 rounded-md transition-colors cursor-pointer ${
                feedback === 'down' ? 'text-[#C24141] bg-[#FCECEC]' : 'text-[#768F9F] hover:text-[#0E6D82] hover:bg-[#EEF6FA]'
              }`}
              title="Needs improvement"
              aria-label="Needs improvement"
            >
              <ThumbsDown className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
