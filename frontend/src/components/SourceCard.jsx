/**
 * SourceCard — displays a single citation with expandable excerpt.
 */
import { useState } from 'react'

export default function SourceCard({ citation }) {
  const [expanded, setExpanded] = useState(false)

  return (
    <div className="card text-sm mb-2">
      <div className="flex items-start justify-between gap-2">
        <div className="flex-1">
          <p className="font-medium text-sakti-700">{citation.title}</p>
          {citation.page && (
            <p className="text-gray-500 text-xs">Page {citation.page}{citation.section ? ` · ${citation.section}` : ''}</p>
          )}
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {citation.verified && (
            <span className="badge bg-green-100 text-green-700">✓ Verified</span>
          )}
          {!citation.verified && (
            <span className="badge bg-yellow-100 text-yellow-700">Unverified</span>
          )}
        </div>
      </div>

      {citation.url && (
        <a
          href={citation.url}
          target="_blank"
          rel="noopener noreferrer"
          className="text-xs text-blue-600 hover:underline mt-1 block truncate"
        >
          {citation.url}
        </a>
      )}

      {citation.excerpt && (
        <>
          <button
            onClick={() => setExpanded((v) => !v)}
            className="text-xs text-sakti-600 mt-1 hover:underline"
          >
            {expanded ? 'Hide excerpt' : 'Show excerpt'}
          </button>
          {expanded && (
            <blockquote className="mt-2 pl-3 border-l-2 border-sakti-300 text-gray-600 italic text-xs">
              {citation.excerpt}
            </blockquote>
          )}
        </>
      )}
    </div>
  )
}
