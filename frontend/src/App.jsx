import React, { useState, useRef, useCallback, useEffect } from 'react'
import {
  MessageSquare,
  Search,
  Layers,
  FlaskConical,
  BookOpen,
  Database,
  Plus,
  Clock,
  ChevronDown,
  ChevronUp,
  Network,
  Settings,
  ExternalLink,
  FileText,
  CheckCircle2,
  Loader2,
  Menu,
  X,
  PanelLeftClose,
  PanelLeftOpen,
  AlertCircle,
  Sparkles,
} from './components/Icons'
import ChatWindow from './components/ChatWindow'
import LanguageSelector from './components/LanguageSelector'
import SourcesModal from './components/SourcesModal'
import GraphExplorer from './components/GraphExplorer'
import ClassifierModal from './components/ClassifierModal'
import ArchitectureModal from './components/ArchitectureModal'
import SettingsModal from './components/SettingsModal'
import { searchPatents, healthCheck } from './services/api'

const RECENT_CONVERSATIONS = [
  {
    title: 'Ayurvedic formulation patent',
    query: 'Can I patent an Ayurvedic herbal formulation in India? Explain Section 3(p) and Section 3(e).',
  },
  {
    title: 'Section 3(p) explanation',
    query: 'Explain Section 3(p) of the Indian Patents Act, 1970 with examples of patentable vs non-patentable inventions.',
  },
  {
    title: 'NBA approval process',
    query: 'What is the NBA approval and Access and Benefit Sharing process under the Biological Diversity Act, 2002?',
  },
  {
    title: 'Patent expiry calculation',
    query: 'How is the 20-year patent expiry date calculated in India under the Patents Act, 1970?',
  },
]

const LEGAL_REFERENCES = [
  {
    label: 'Indian Patents Act, 1970',
    url: 'https://ipindia.gov.in/pages/patents/publications/acts',
  },
  {
    label: 'Patent Rules, 2003',
    url: 'https://ipindia.gov.in/pages/patents/publications/rules',
  },
  {
    label: 'MPOPP (Latest)',
    url: 'https://ipindia.gov.in/writereaddata/Portal/Images/pdf/Manual_for_Patent_Office_Practice_and_Procedure_.pdf',
  },
  {
    label: 'Biological Diversity Act, 2002',
    url: 'https://www.indiacode.nic.in/handle/123456789/2046',
  },
  {
    label: 'TKDL',
    url: 'https://www.csir.res.in/',
  },
]

function BrandLogoSvg({ size = 36 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      {/* Botanical leaves */}
      <path d="M23 5C28 6 32 10 31 17C26 17 22 12 23 5Z" fill="#41BA88" />
      <path d="M30 11C34 12 37 16 36 22C31 22 28 18 30 11Z" fill="#1C9471" />
      <path d="M10 8C14 6 18 8 19 14C14 15 10 12 10 8Z" fill="#5CCB9B" />
      {/* Pestle */}
      <path d="M25 8L19 20" stroke="#0D6E6B" strokeWidth="3.2" strokeLinecap="round" />
      {/* Mortar */}
      <path
        d="M8 20H32C32 27 27 32 22 33H18C13 32 8 27 8 20Z"
        fill="url(#headerMortar)"
      />
      <rect x="14" y="33" width="12" height="3.2" rx="1.6" fill="#0B5763" />
      <defs>
        <linearGradient id="headerMortar" x1="8" y1="20" x2="32" y2="33" gradientUnits="userSpaceOnUse">
          <stop stopColor="#26A98D" />
          <stop offset="1" stopColor="#0D5D78" />
        </linearGradient>
      </defs>
    </svg>
  )
}

export default function App() {
  const [language, setLanguage] = useState('en')
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [recentOpen, setRecentOpen] = useState(true)
  const [activeNav, setActiveNav] = useState('chat')
  const [chatSessionId, setChatSessionId] = useState(0)

  const [speechSpeed, setSpeechSpeed] = useState(1.0)
  const [autoPlay, setAutoPlay] = useState(false)

  const [sourcesOpen, setSourcesOpen] = useState(false)
  const [graphOpen, setGraphOpen] = useState(false)
  const [classifierOpen, setClassifierOpen] = useState(false)
  const [architectureOpen, setArchitectureOpen] = useState(false)
  const [settingsOpen, setSettingsOpen] = useState(false)

  const [queuedQuery, setQueuedQuery] = useState(null)

  // Live Patent Search & Prior-Art Verification Panel state
  const [patentQuery, setPatentQuery] = useState('')
  const [patentLoading, setPatentLoading] = useState(false)
  const [priorArtState, setPriorArtState] = useState({
    searched: false,
    query: '',
    totalFound: 0,
    records: [],
    error: null,
  })
  const patentInputRef = useRef(null)

  // Proactively wake backend on page load to eliminate cold-start wait on first query
  useEffect(() => {
    healthCheck().catch(() => {})
  }, [])

  const handleNewChat = () => {
    setChatSessionId((prev) => prev + 1)
    setQueuedQuery(null)
    setActiveNav('chat')
    setPriorArtState({
      searched: false,
      query: '',
      totalFound: 0,
      records: [],
      error: null,
    })
  }

  const dispatchQuery = (queryText) => {
    setQueuedQuery({ text: queryText, ts: Date.now() })
    setActiveNav('chat')
    setMobileMenuOpen(false)
  }

  const handleLatestPatents = useCallback((records) => {
    if (!Array.isArray(records)) return
    setPriorArtState((prev) => ({
      ...prev,
      searched: true,
      totalFound: records.length,
      records,
      error: null,
    }))
  }, [])

  const handlePatentSearchSubmit = async (e) => {
    e.preventDefault()
    const q = patentQuery.trim()
    if (!q || patentLoading) return
    setPatentLoading(true)
    setPriorArtState((prev) => ({ ...prev, error: null }))
    try {
      const { data } = await searchPatents(q, 'All')
      const records = data?.records || []
      setPriorArtState({
        searched: true,
        query: q,
        totalFound: data?.total_found ?? records.length,
        records,
        error: null,
      })
    } catch (err) {
      setPriorArtState({
        searched: true,
        query: q,
        totalFound: 0,
        records: [],
        error: err.response?.data?.detail || 'Patent search service unavailable.',
      })
    } finally {
      setPatentLoading(false)
    }
  }

  const navItems = [
    {
      id: 'chat',
      label: 'Chat Assistant',
      icon: MessageSquare,
      onClick: () => {
        setActiveNav('chat')
        setMobileMenuOpen(false)
      },
    },
    {
      id: 'patent_search',
      label: 'Patent Search',
      icon: Search,
      onClick: () => {
        setActiveNav('patent_search')
        setMobileMenuOpen(false)
        setTimeout(() => patentInputRef.current?.focus(), 50)
      },
    },
    {
      id: 'prior_art',
      label: 'Prior-Art Verification',
      icon: Layers,
      onClick: () => {
        setActiveNav('prior_art')
        setMobileMenuOpen(false)
        setTimeout(() => patentInputRef.current?.focus(), 50)
      },
    },
    {
      id: 'screener',
      label: 'Formulation Screener',
      icon: FlaskConical,
      onClick: () => {
        setClassifierOpen(true)
        setMobileMenuOpen(false)
      },
    },
    {
      id: 'legal',
      label: 'Legal References',
      icon: BookOpen,
      onClick: () => {
        setSourcesOpen(true)
        setMobileMenuOpen(false)
      },
    },
    {
      id: 'knowledge_base',
      label: 'Knowledge Base',
      icon: Database,
      onClick: () => {
        setGraphOpen(true)
        setMobileMenuOpen(false)
      },
    },
  ]

  const sidebarContent = (
    <div className="flex flex-col h-full bg-gradient-to-b from-[#0E5176] via-[#0B4263] to-[#08314A] text-white select-none">
      {/* Main Nav Items */}
      <nav className="px-3 pt-4 pb-2 space-y-1">
        {navItems.map((item) => {
          const Icon = item.icon
          const isActive = activeNav === item.id
          return (
            <button
              key={item.id}
              type="button"
              onClick={item.onClick}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-[13.5px] font-medium transition-all cursor-pointer ${
                isActive
                  ? 'bg-gradient-to-r from-[#1A7D9B] to-[#146582] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.2)]'
                  : 'text-[#C8DFEB] hover:bg-white/10 hover:text-white'
              }`}
            >
              <Icon className="w-4 h-4 flex-shrink-0 opacity-90" />
              <span className="truncate">{item.label}</span>
            </button>
          )
        })}

        {/* New Chat Button */}
        <button
          type="button"
          onClick={handleNewChat}
          className="w-full mt-2 flex items-center justify-center gap-2 px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/18 border border-white/15 text-[13px] font-semibold text-white transition-colors cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>New Chat</span>
        </button>
      </nav>

      {/* Divider */}
      <div className="mx-3 my-2 border-t border-white/12" />

      {/* Recent Conversations */}
      <div className="flex-1 overflow-y-auto px-3 py-1">
        <button
          type="button"
          onClick={() => setRecentOpen(!recentOpen)}
          className="w-full flex items-center justify-between px-2 py-1.5 text-[12px] font-semibold text-[#A7CBDD] hover:text-white transition-colors cursor-pointer"
        >
          <span className="flex items-center gap-2">
            <Clock className="w-3.5 h-3.5" />
            <span>Recent Conversations</span>
          </span>
          {recentOpen ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
        </button>

        {recentOpen && (
          <div className="mt-1.5 space-y-1">
            {RECENT_CONVERSATIONS.map((conv, i) => (
              <button
                key={i}
                type="button"
                onClick={() => dispatchQuery(conv.query)}
                className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-[12.5px] text-left transition-all cursor-pointer ${
                  i === 0
                    ? 'bg-[#2C7291]/80 text-white font-medium border border-white/15'
                    : 'text-[#C6DCE8] hover:bg-white/10 hover:text-white'
                }`}
              >
                <FileText className="w-3.5 h-3.5 flex-shrink-0 opacity-80" />
                <span className="truncate">{conv.title}</span>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Bottom Ayurvedic Innovation Card */}
      <div className="p-3 mt-auto">
        <button
          type="button"
          onClick={() => setArchitectureOpen(true)}
          className="w-full rounded-2xl p-3.5 bg-gradient-to-br from-[#23A094]/85 via-[#167B84]/90 to-[#0C5069]/95 border border-white/15 text-center shadow-md hover:brightness-105 transition-all cursor-pointer"
          title="View System Architecture & Pipeline"
        >
          <div className="flex justify-center mb-1.5">
            <svg width="32" height="32" viewBox="0 0 36 36" fill="none" aria-hidden="true">
              <path d="M23 6L18 16" stroke="#DDF7EE" strokeWidth="2.8" strokeLinecap="round" />
              <path d="M25 7C29 8 31 11 30 16C26 16 24 12 25 7Z" fill="#A9F0D1" fillOpacity="0.85" />
              <path d="M8 16H28C28 22 24 27 19.5 28H16.5C12 27 8 22 8 16Z" fill="#E8FAF3" fillOpacity="0.92" />
              <rect x="13" y="28" width="10" height="3" rx="1.5" fill="#BFEFE0" />
            </svg>
          </div>
          <div className="text-[13.5px] font-bold text-white leading-tight">
            Ayurvedic Innovation
          </div>
          <div className="text-[11.5px] text-[#C8EFE8] mt-0.5 font-medium">
            IP Guidance
          </div>
        </button>
      </div>
    </div>
  )

  return (
    <div className="h-screen w-screen overflow-hidden flex flex-col bg-[#F1F7FA] text-[#162B3A]">
      {/* TOP HEADER BAR (Sky-teal wave gradient matching mockup) */}
      <header className="relative h-16 flex-shrink-0 bg-gradient-to-r from-[#E4F4FB] via-[#F4FAFE] to-[#D8EEF8] border-b border-[#CBE0EC] px-3 lg:px-5 flex items-center justify-between gap-3 z-20 overflow-visible">
        {/* Subtle decorative wave SVG */}
        <svg
          width="100%"
          height="64"
          viewBox="0 0 1200 64"
          preserveAspectRatio="none"
          className="absolute inset-0 w-full h-full pointer-events-none opacity-55"
          aria-hidden="true"
        >
          <path
            d="M0,48 C240,12 480,68 760,28 C960,2 1090,34 1200,18 L1200,64 L0,64 Z"
            fill="#CEEAF6"
          />
        </svg>

        {/* Left: Sidebar Toggle + Logo & Title */}
        <div className="relative z-10 flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            className="lg:hidden p-2 rounded-xl bg-white/80 border border-[#CFE0EA] text-[#0D4B6E] hover:bg-white cursor-pointer"
            aria-label="Open navigation menu"
          >
            <Menu className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="hidden lg:inline-flex p-2 rounded-xl bg-white/75 border border-[#CFE0EA] text-[#0D4B6E] hover:bg-white transition-colors cursor-pointer"
            title={sidebarOpen ? 'Collapse sidebar' : 'Expand sidebar'}
            aria-label={sidebarOpen ? 'Collapse sidebar' : 'Expand sidebar'}
          >
            {sidebarOpen ? <PanelLeftClose className="w-4 h-4" /> : <PanelLeftOpen className="w-4 h-4" />}
          </button>

          <div className="flex items-center gap-2 min-w-0">
            <BrandLogoSvg size={32} />
            <div className="min-w-0">
              <h1 className="text-[14px] sm:text-[18px] font-extrabold tracking-tight text-[#0D4363] leading-tight truncate">
                IP SHAKTI SAHAYAK
              </h1>
              <p className="hidden sm:block text-[11.5px] font-medium text-[#4A7085] leading-tight truncate">
                AI Patent Research Assistant
              </p>
            </div>
          </div>
        </div>

        {/* Right: Language + Sources + Knowledge Graph + Settings pills */}
        <div className="relative z-10 flex items-center gap-1.5 sm:gap-2 flex-nowrap flex-shrink-0 justify-end">
          <LanguageSelector value={language} onChange={setLanguage} />

          <button
            type="button"
            onClick={() => setSourcesOpen(true)}
            className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-[#CFE0EA] text-[12.5px] font-medium text-[#173347] hover:bg-[#F1F8FC] hover:border-[#8DC2D8] transition-colors shadow-[0_1px_2px_rgba(13,75,110,0.05)] cursor-pointer"
          >
            <Layers className="w-3.5 h-3.5 text-[#0E6D82]" />
            <span>Sources</span>
          </button>

          <button
            type="button"
            onClick={() => setGraphOpen(true)}
            className="hidden md:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-[#CFE0EA] text-[12.5px] font-medium text-[#173347] hover:bg-[#F1F8FC] hover:border-[#8DC2D8] transition-colors shadow-[0_1px_2px_rgba(13,75,110,0.05)] cursor-pointer"
          >
            <Network className="w-3.5 h-3.5 text-[#0E6D82]" />
            <span>Knowledge Graph</span>
          </button>

          <button
            type="button"
            onClick={() => setSettingsOpen(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-[#CFE0EA] text-[12.5px] font-medium text-[#173347] hover:bg-[#F1F8FC] hover:border-[#8DC2D8] transition-colors shadow-[0_1px_2px_rgba(13,75,110,0.05)] cursor-pointer"
          >
            <Settings className="w-3.5 h-3.5 text-[#0E6D82]" />
            <span className="hidden sm:inline">Settings</span>
          </button>
        </div>
      </header>

      {/* MAIN 3-COLUMN WORKSPACE */}
      <div className="flex-1 min-h-0 flex overflow-hidden">
        {/* Desktop Collapsible Left Sidebar */}
        {sidebarOpen && (
          <aside className="hidden lg:flex lg:w-[248px] flex-shrink-0 flex-col border-r border-[#0A3854] shadow-md z-10">
            {sidebarContent}
          </aside>
        )}

        {/* Mobile Drawer Left Sidebar */}
        {mobileMenuOpen && (
          <div className="fixed inset-0 z-50 lg:hidden flex">
            <div
              className="fixed inset-0 bg-[#082436]/50 backdrop-blur-xs"
              onClick={() => setMobileMenuOpen(false)}
            />
            <aside className="relative w-[260px] max-w-[82vw] h-full shadow-2xl z-10 flex flex-col">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="absolute top-3 right-3 p-1.5 rounded-lg bg-white/15 text-white hover:bg-white/25 cursor-pointer"
                aria-label="Close menu"
              >
                <X className="w-4 h-4" />
              </button>
              {sidebarContent}
            </aside>
          </div>
        )}

        {/* CENTER CHAT AREA */}
        <main className="flex-1 min-w-0 min-h-0 flex flex-col p-3 lg:p-4">
          <ChatWindow
            key={chatSessionId}
            language={language}
            speechSpeed={speechSpeed}
            autoPlay={autoPlay}
            initialQuery={queuedQuery}
            onOpenClassifier={() => setClassifierOpen(true)}
            onLatestPatents={handleLatestPatents}
          />
        </main>

        {/* RIGHT UTILITY PANEL (Desktop lg+) */}
        <aside className="hidden lg:flex lg:w-[300px] xl:w-[320px] flex-shrink-0 flex-col gap-3 p-3 lg:py-4 lg:pr-4 lg:pl-0 overflow-y-auto">
          {/* Card 1: Patent Search */}
          <section className="rounded-2xl bg-white border border-[#D7E6EE] p-3.5 shadow-[0_2px_10px_rgba(13,75,110,0.04)]">
            <div className="flex items-start gap-2.5 mb-2.5">
              <div className="w-7 h-7 rounded-lg bg-[#E4F4FA] text-[#0E6D82] flex items-center justify-center flex-shrink-0 mt-0.5">
                <Search className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-[14px] font-bold text-[#0F3C54] leading-tight">
                  Patent Search
                </h3>
                <p className="text-[11.5px] text-[#5D7B8C] mt-0.5 leading-snug">
                  Search existing patents from global databases.
                </p>
              </div>
            </div>

            <form onSubmit={handlePatentSearchSubmit} className="flex items-center gap-1.5">
              <input
                ref={patentInputRef}
                type="text"
                value={patentQuery}
                onChange={(e) => setPatentQuery(e.target.value)}
                placeholder="Enter keywords (e.g., Ashwagandha extract)"
                className="flex-1 min-w-0 px-3 py-2 rounded-xl border border-[#CEE0EA] bg-[#FAFCFE] text-[12.5px] text-[#142B3B] placeholder-[#829CAB] focus:outline-none focus:border-[#0E6D82] focus:bg-white transition-colors"
              />
              <button
                type="submit"
                disabled={patentLoading || !patentQuery.trim()}
                className="w-9 h-9 rounded-xl bg-[#0D5D78] hover:bg-[#094960] disabled:bg-[#9DC0CE] text-white flex items-center justify-center flex-shrink-0 transition-colors cursor-pointer"
                title="Search live patent databases"
                aria-label="Search live patent databases"
              >
                {patentLoading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Search className="w-4 h-4" />
                )}
              </button>
            </form>
          </section>

          {/* Card 2: Prior-Art Verification */}
          <section className="rounded-2xl bg-white border border-[#D7E6EE] p-3.5 shadow-[0_2px_10px_rgba(13,75,110,0.04)]">
            <div className="flex items-start gap-2.5 mb-2.5">
              <div className="w-7 h-7 rounded-lg bg-[#E4F4FA] text-[#0E6D82] flex items-center justify-center flex-shrink-0 mt-0.5">
                <Layers className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-[14px] font-bold text-[#0F3C54] leading-tight">
                  Prior-Art Verification
                </h3>
                <p className="text-[11.5px] text-[#5D7B8C] mt-0.5 leading-snug">
                  Check similar inventions and patentability.
                </p>
              </div>
            </div>

            {patentLoading ? (
              <div className="rounded-xl bg-[#F0F8FC] border border-[#CFE4EE] px-3 py-2.5 flex items-center gap-2 text-[12.5px] text-[#0E6D82] font-medium">
                <Loader2 className="w-4 h-4 animate-spin flex-shrink-0" />
                <span>Searching live patent records...</span>
              </div>
            ) : priorArtState.error ? (
              <div className="rounded-xl bg-[#FFF2F2] border border-[#F3C5C5] px-3 py-2.5 flex items-start gap-2 text-[12px] text-[#9B2C2C]">
                <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
                <span>{priorArtState.error}</span>
              </div>
            ) : priorArtState.records.length > 0 ? (
              <div className="space-y-2">
                <div className="rounded-xl bg-[#EAF6FB] border border-[#BFE0EE] px-3 py-2 flex items-center justify-between gap-2">
                  <span className="text-[12px] font-bold text-[#0D4B6E]">
                    {priorArtState.totalFound} patent record{priorArtState.totalFound === 1 ? '' : 's'} found
                  </span>
                  {priorArtState.query && (
                    <button
                      type="button"
                      onClick={() =>
                        dispatchQuery(
                          `Analyze these patents related to "${priorArtState.query}" and explain prior-art risks under Indian patent law.`
                        )
                      }
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#0E6D82] hover:underline cursor-pointer"
                    >
                      <Sparkles className="w-3 h-3" /> Analyze
                    </button>
                  )}
                </div>

                <div className="space-y-1.5 max-h-40 overflow-y-auto pr-0.5">
                  {priorArtState.records.slice(0, 4).map((rec, idx) => (
                    <a
                      key={idx}
                      href={rec.official_record_link || rec.inpass_search_link || rec.patentscope_search_link}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="block rounded-lg border border-[#DCE8EE] bg-[#FAFCFE] hover:bg-[#EDF6FA] px-2.5 py-2 transition-colors"
                    >
                      <div className="text-[12px] font-semibold text-[#133346] line-clamp-1">
                        {rec.title}
                      </div>
                      <div className="flex items-center justify-between gap-1 mt-0.5 text-[11px] text-[#0E6D82]">
                        <span className="font-mono truncate">{rec.publication_number}</span>
                        <ExternalLink className="w-3 h-3 flex-shrink-0" />
                      </div>
                    </a>
                  ))}
                </div>
              </div>
            ) : (
              <div className="rounded-xl bg-[#EAF8F1] border border-[#BDE5CF] px-3 py-2.5 flex items-center gap-2.5">
                <span className="w-5 h-5 rounded-full bg-[#1C8E61] text-white flex items-center justify-center flex-shrink-0">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                </span>
                <div className="min-w-0">
                  <div className="text-[12.5px] font-bold text-[#145338] leading-tight">
                    No similar patents found
                  </div>
                  <div className="text-[11.5px] text-[#286B4E] mt-0.5">
                    ({priorArtState.totalFound} relevant results)
                  </div>
                </div>
              </div>
            )}
          </section>

          {/* Card 3: Legal References */}
          <section className="rounded-2xl bg-white border border-[#D7E6EE] p-3.5 shadow-[0_2px_10px_rgba(13,75,110,0.04)]">
            <div className="flex items-start gap-2.5 mb-2.5">
              <div className="w-7 h-7 rounded-lg bg-[#E4F4FA] text-[#0E6D82] flex items-center justify-center flex-shrink-0 mt-0.5">
                <BookOpen className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-[14px] font-bold text-[#0F3C54] leading-tight">
                  Legal References
                </h3>
                <p className="text-[11.5px] text-[#5D7B8C] mt-0.5 leading-snug">
                  Quick access to key IP and regulatory documents.
                </p>
              </div>
            </div>

            <div className="space-y-1.5">
              {LEGAL_REFERENCES.map((ref, idx) => (
                <a
                  key={idx}
                  href={ref.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg border border-[#DCE8EE] bg-[#FAFCFE] hover:bg-[#EDF6FA] hover:border-[#A8CCDE] transition-colors text-[12px] text-[#0E6D82] font-medium"
                >
                  <span className="flex items-center gap-2 min-w-0">
                    <FileText className="w-3.5 h-3.5 flex-shrink-0 text-[#4C7A91]" />
                    <span className="truncate underline underline-offset-2">{ref.label}</span>
                  </span>
                  <ExternalLink className="w-3.5 h-3.5 flex-shrink-0 text-[#4C7A91]" />
                </a>
              ))}
            </div>
          </section>

          {/* Card 4: Formulation Screener */}
          <section className="rounded-2xl bg-white border border-[#D7E6EE] p-3.5 shadow-[0_2px_10px_rgba(13,75,110,0.04)]">
            <div className="flex items-start gap-2.5 mb-3">
              <div className="w-7 h-7 rounded-lg bg-[#DFF1E8] text-[#147C63] flex items-center justify-center flex-shrink-0 mt-0.5">
                <FlaskConical className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-[14px] font-bold text-[#0F3C54] leading-tight">
                  Formulation Screener
                </h3>
                <p className="text-[11.5px] text-[#5D7B8C] mt-0.5 leading-snug">
                  Check patentability of your Ayurvedic formulation.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setClassifierOpen(true)}
              className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-[#137D8E] to-[#0D5B72] hover:from-[#0F6E7E] hover:to-[#0A4D61] text-white text-[13px] font-semibold flex items-center justify-center gap-2 shadow-sm transition-all cursor-pointer"
            >
              <FlaskConical className="w-4 h-4" />
              <span>Assess Formulation</span>
            </button>
          </section>
        </aside>
      </div>

      {/* Existing Modals Preserved */}
      <SourcesModal isOpen={sourcesOpen} onClose={() => setSourcesOpen(false)} />
      <GraphExplorer isOpen={graphOpen} onClose={() => setGraphOpen(false)} />
      <ClassifierModal
        isOpen={classifierOpen}
        onClose={() => setClassifierOpen(false)}
        onRunCheck={(query) => dispatchQuery(query)}
      />
      <ArchitectureModal isOpen={architectureOpen} onClose={() => setArchitectureOpen(false)} />
      <SettingsModal
        isOpen={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        speechSpeed={speechSpeed}
        setSpeechSpeed={setSpeechSpeed}
        autoPlay={autoPlay}
        setAutoPlay={setAutoPlay}
      />
    </div>
  )
}
