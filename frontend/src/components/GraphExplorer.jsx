/**
 * GraphExplorer — Visualizes statutory entities, relationships, and Neo4j knowledge graph.
 */
import { useState } from 'react'
import { useGraph } from '../hooks/useGraph'

export default function GraphExplorer({ isOpen, onClose }) {
  const [query, setQuery] = useState('')
  const { elements, loading, search } = useGraph()

  if (!isOpen) return null

  const handleSearch = (e) => {
    e.preventDefault()
    if (query.trim()) search(query.trim())
  }

  // Pre-curated statutory nodes for instant exploration
  const statutoryNodes = [
    { label: 'Section 3(p)', type: 'Statute Exclusion', relation: 'Protects TKDL documented remedies' },
    { label: 'Curcuma longa (Turmeric)', type: 'Medicinal Plant', relation: 'Prior art revocation case 1997' },
    { label: 'Section 6 NBA', type: 'Mandatory Approval', relation: 'Required for commercialization of bio-resources' },
    { label: 'Rule 158-B', type: 'Ayush Drug Rule', relation: 'Governs safety and pilot efficacy criteria' },
    { label: 'Form 1 & Form 2', type: 'Patent Specification', relation: 'Provisional and Complete filings' },
    { label: 'A61K 36/00', type: 'IPC Class', relation: 'International patent class for herbal preparations' },
  ]

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm animate-in fade-in duration-150">
      <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[85vh] flex flex-col shadow-float border border-[#E5EAE3]">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#E5EAE3]">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-lg bg-[#E7F0E7] flex items-center justify-center text-[#64866B]">
              🕸️
            </div>
            <div>
              <h2 className="text-sm font-bold text-[#202820]">Statutory Knowledge Graph</h2>
              <p className="text-xs text-[#737D73]">Explore semantic entities, legal cross-references &amp; bio-resources</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-[#737D73] hover:text-[#202820] text-sm w-8 h-8 rounded-lg flex items-center justify-center hover:bg-[#F7F9F6]"
          >
            ✕
          </button>
        </div>

        <div className="p-6 overflow-y-auto space-y-4">
          {/* Search bar */}
          <form onSubmit={handleSearch} className="flex gap-2">
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search entity (e.g. Ashwagandha, Section 3, TKDL, Neem)..."
              className="flex-1 text-xs border border-[#E5EAE3] rounded-xl px-3.5 py-2.5 focus:outline-none focus:border-[#64866B] bg-[#F7F9F6] text-[#202820]"
            />
            <button
              type="submit"
              disabled={loading}
              className="px-4 py-2.5 text-xs font-semibold text-white bg-[#64866B] rounded-xl hover:bg-[#537259] transition-all shadow-subtle disabled:opacity-50"
            >
              {loading ? 'Searching...' : 'Explore'}
            </button>
          </form>

          {/* Graph Entities Grid */}
          <div className="border border-[#E5EAE3] rounded-2xl p-4 bg-[#F7F9F6]">
            <div className="text-[10px] font-bold uppercase tracking-wider text-[#737D73] mb-3">
              ACTIVE STATUTORY NODES &amp; RELATIONSHIPS
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {(elements?.nodes?.length > 0
                ? elements.nodes.map((n) => ({
                    label: n.data.label,
                    type: n.data.type || 'Entity',
                    relation: n.data.desc || 'Connected in regulatory ontology',
                  }))
                : statutoryNodes
              ).map((node, i) => (
                <div
                  key={i}
                  className="bg-white border border-[#E5EAE3] rounded-xl p-3 hover:border-[#64866B] transition-all"
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs font-bold text-[#202820]">{node.label}</span>
                    <span className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-[#E7F0E7] text-[#3F5644]">
                      {node.type}
                    </span>
                  </div>
                  <p className="text-[11px] text-[#737D73]">{node.relation}</p>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="px-6 py-3 border-t border-[#E5EAE3] bg-[#F7F9F6] rounded-b-2xl flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold text-[#202820] bg-white border border-[#E5EAE3] rounded-xl hover:bg-[#F7F9F6] shadow-subtle"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  )
}
