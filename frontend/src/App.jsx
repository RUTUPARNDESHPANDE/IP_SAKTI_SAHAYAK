/**
 * IP-SAKTI Sahayak — Main Application Shell
 * ChatGPT-like clean interface with soft botanical Ayurveda styling.
 */
import { useState } from 'react'
import ChatWindow from './components/ChatWindow'
import LanguageSelector from './components/LanguageSelector'
import SourcesModal from './components/SourcesModal'
import GraphExplorer from './components/GraphExplorer'
import ClassifierModal from './components/ClassifierModal'
import ArchitectureModal from './components/ArchitectureModal'
import SettingsModal from './components/SettingsModal'

export default function App() {
  const [language, setLanguage] = useState('en')
  const [sidebarOpen, setSidebarOpen] = useState(() => typeof window !== 'undefined' ? window.innerWidth >= 1024 : true)
  const [model, setModel] = useState('Nemotron-3 Ultra')
  const [showModelDropdown, setShowModelDropdown] = useState(false)

  // Voice & system settings
  const [speechSpeed, setSpeechSpeed] = useState(1.0)
  const [autoPlay, setAutoPlay] = useState(false)

  // Modals state
  const [sourcesOpen, setSourcesOpen] = useState(false)
  const [graphOpen, setGraphOpen] = useState(false)
  const [classifierOpen, setClassifierOpen] = useState(false)
  const [architectureOpen, setArchitectureOpen] = useState(false)
  const [settingsOpen, setSettingsOpen] = useState(false)

  // Saved / Recent Conversations
  const [savedChats] = useState([
    {
      id: 1,
      title: 'Section 3(p) Traditional Knowledge',
      query: 'What is Section 3(p) of the Patents Act 1970? Explain the traditional knowledge exclusion for Ayurvedic patents with examples.',
    },
    {
      id: 2,
      title: 'NBA Approval under Section 6 BDA',
      query: 'What are the specific NBA National Biodiversity Authority approval requirements under Section 6 of Biological Diversity Act 2002 for commercializing an Ayurvedic formulation?',
    },
    {
      id: 3,
      title: 'Patent Filing Forms & Steps',
      query: 'What is the step-by-step patent application process in India? Explain Form 1, Form 2, Form 3, Form 5, and Form 18.',
    },
  ])

  // Trigger inquiry from sidebar or modal
  const [queuedQuery, setQueuedQuery] = useState(null)

  const handleStartNewChat = () => {
    window.location.reload()
  }

  const handleSelectChat = (query) => {
    setQueuedQuery(query)
  }

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-[#FFFFFF] text-[#202820]">
      {/* ═══════════════════ 2. LEFT SIDEBAR (Collapsible) ═══════════════════ */}
      {/* Mobile Backdrop */}
      {sidebarOpen && (
        <div
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 bg-black/25 backdrop-blur-xs z-30 lg:hidden"
        />
      )}

      <aside
        className={`fixed lg:relative inset-y-0 left-0 flex-shrink-0 bg-[#F7F9F6] border-r border-[#E5EAE3] flex flex-col justify-between transition-all duration-200 z-40 lg:z-30 h-full ${
          sidebarOpen ? 'w-64 translate-x-0' : 'w-0 -translate-x-full lg:w-0 overflow-hidden border-none'
        }`}
      >
        <div className="p-3.5 flex flex-col h-full overflow-y-auto">
          {/* Logo and Name */}
          <div className="flex items-center justify-between gap-2 mb-4 px-1">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-[#E7F0E7] border border-[#C8D9C8] flex items-center justify-center text-[#64866B] shadow-subtle flex-shrink-0">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-4 h-4">
                  <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5" />
                </svg>
              </div>
              <div>
                <div className="text-xs font-bold tracking-tight text-[#202820]">IP-SAKTI Sahayak</div>
                <div className="text-[10px] text-[#737D73] font-medium">Ayurveda IP Assistant</div>
              </div>
            </div>

            {/* Sidebar close toggle button */}
            <button
              onClick={() => setSidebarOpen(false)}
              className="p-1 rounded-lg text-[#737D73] hover:text-[#202820] hover:bg-[#E5EAE3] transition-colors"
              title="Close sidebar"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-4 h-4">
                <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
                <line x1="9" y1="3" x2="9" y2="21" />
              </svg>
            </button>
          </div>

          {/* New Chat Button */}
          <button
            onClick={handleStartNewChat}
            className="w-full flex items-center justify-between px-3.5 py-2.5 text-xs font-semibold text-[#202820] bg-white border border-[#E5EAE3] rounded-xl shadow-subtle hover:bg-[#F7F9F6] hover:border-[#64866B] transition-all mb-4 group"
          >
            <div className="flex items-center gap-2">
              <svg viewBox="0 0 24 24" fill="none" stroke="#64866B" strokeWidth="2.5" className="w-3.5 h-3.5">
                <line x1="12" y1="5" x2="12" y2="19" />
                <line x1="5" y1="12" x2="19" y2="12" />
              </svg>
              <span>New chat</span>
            </div>
            <span className="text-[10px] text-[#737D73] font-normal group-hover:text-[#64866B]">Ctrl+N</span>
          </button>

          {/* Recent Conversations / Saved Chats */}
          <div className="mb-4 flex-1">
            <div className="text-[10px] font-bold uppercase tracking-wider text-[#737D73] mb-2 px-1">
              Recent Conversations
            </div>
            <div className="space-y-1">
              {savedChats.map((chat) => (
                <button
                  key={chat.id}
                  onClick={() => handleSelectChat(chat.query)}
                  className="w-full flex items-center gap-2 px-2.5 py-2 rounded-xl text-xs text-[#202820] hover:bg-white hover:border-[#E5EAE3] border border-transparent transition-all text-left truncate shadow-none hover:shadow-subtle"
                  title={chat.title}
                >
                  <svg viewBox="0 0 24 24" fill="none" stroke="#737D73" strokeWidth="2" className="w-3.5 h-3.5 flex-shrink-0">
                    <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
                  </svg>
                  <span className="truncate">{chat.title}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Navigation Links: Sources, Knowledge Graph, Settings */}
          <div className="pt-3 border-t border-[#E5EAE3] space-y-1">
            <button
              onClick={() => setSourcesOpen(true)}
              className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-[#202820] hover:bg-white hover:shadow-subtle transition-all text-left"
            >
              <span className="text-[#64866B]">📚</span>
              <span>Sources / Legal Documents</span>
            </button>

            <button
              onClick={() => setGraphOpen(true)}
              className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-[#202820] hover:bg-white hover:shadow-subtle transition-all text-left"
            >
              <span className="text-[#64866B]">🕸️</span>
              <span>Knowledge Graph</span>
            </button>

            <button
              onClick={() => setClassifierOpen(true)}
              className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-[#202820] hover:bg-white hover:shadow-subtle transition-all text-left"
            >
              <span className="text-[#64866B]">⚖️</span>
              <span>Formulation Screener</span>
            </button>

            <button
              onClick={() => setArchitectureOpen(true)}
              className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-[#202820] hover:bg-white hover:shadow-subtle transition-all text-left"
            >
              <span className="text-[#64866B]">⚡</span>
              <span>Architecture Pipeline</span>
            </button>

            <button
              onClick={() => setSettingsOpen(true)}
              className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-[#202820] hover:bg-white hover:shadow-subtle transition-all text-left"
            >
              <span className="text-[#737D73]">⚙️</span>
              <span>Settings</span>
            </button>
          </div>

          {/* User / Ministry Pill at bottom */}
          <div className="mt-3 pt-3 border-t border-[#E5EAE3] flex items-center gap-2.5 px-1">
            <div className="w-7 h-7 rounded-full bg-[#E7F0E7] text-[#3F5644] font-bold text-xs flex items-center justify-center flex-shrink-0">
              AY
            </div>
            <div className="flex-1 truncate">
              <div className="text-xs font-semibold text-[#202820] truncate">Ayush Innovator</div>
              <div className="text-[10px] text-[#737D73] truncate">Ministry of Ayush</div>
            </div>
          </div>
        </div>
      </aside>

      {/* ═══════════════════ MAIN VIEW ═══════════════════ */}
      <div className="flex-1 flex flex-col h-full overflow-hidden">
        {/* ── 3. TOP NAVIGATION ── */}
        <header className="h-14 flex-shrink-0 bg-white border-b border-[#E5EAE3] px-4 flex items-center justify-between gap-3 z-20">
          {/* Left section: Toggle Sidebar + Title + Model Selector */}
          <div className="flex items-center gap-3">
            {!sidebarOpen && (
              <button
                onClick={() => setSidebarOpen(true)}
                className="p-1.5 text-[#737D73] hover:text-[#202820] hover:bg-[#F7F9F6] rounded-xl transition-colors"
                title="Open sidebar"
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-4 h-4">
                  <line x1="3" y1="12" x2="21" y2="12" />
                  <line x1="3" y1="6" x2="21" y2="6" />
                  <line x1="3" y1="18" x2="21" y2="18" />
                </svg>
              </button>
            )}

            <div className="flex items-center gap-2">
              <span className="text-sm font-bold text-[#202820] tracking-tight">
                IP-SAKTI Sahayak
              </span>
            </div>

            {/* AI Model Selector */}
            <div className="relative hidden sm:block">
              <button
                onClick={() => setShowModelDropdown(!showModelDropdown)}
                className="flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-[#202820] bg-[#F7F9F6] border border-[#E5EAE3] rounded-xl hover:bg-white hover:border-[#64866B] transition-all shadow-subtle"
              >
                <span className="text-[#64866B] font-bold text-[11px]">⚡</span>
                <span className="font-semibold">{model}</span>
                <span className="text-[10px] text-[#737D73]">▾</span>
              </button>

              {showModelDropdown && (
                <div className="absolute left-0 mt-1.5 w-52 bg-white border border-[#E5EAE3] rounded-2xl shadow-float py-1.5 z-50 text-xs">
                  {['Nemotron-3 Ultra', 'Gemini 1.5 Flash', 'Gemini 1.5 Pro', 'Multilingual RAG Engine'].map((m) => (
                    <button
                      key={m}
                      onClick={() => {
                        setModel(m)
                        setShowModelDropdown(false)
                      }}
                      className={`w-full text-left px-3.5 py-2 hover:bg-[#F7F9F6] transition-colors ${
                        model === m ? 'font-bold text-[#64866B] bg-[#E7F0E7]' : 'text-[#202820]'
                      }`}
                    >
                      {m}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Right section: Language selector, Sources, Knowledge Graph, Settings */}
          <div className="flex items-center gap-2">
            {/* Language Selector (English, Kannada, Hindi) */}
            <LanguageSelector value={language} onChange={setLanguage} />

            {/* Sources Button */}
            <button
              onClick={() => setSourcesOpen(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#202820] bg-white border border-[#E5EAE3] rounded-xl hover:bg-[#F7F9F6] hover:border-[#64866B] transition-all shadow-subtle"
              title="Official Statutory Legal Sources"
            >
              <span className="text-sm">📚</span>
              <span className="hidden sm:inline">Sources</span>
            </button>

            {/* Knowledge Graph Button */}
            <button
              onClick={() => setGraphOpen(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#202820] bg-white border border-[#E5EAE3] rounded-xl hover:bg-[#F7F9F6] hover:border-[#64866B] transition-all shadow-subtle"
              title="Statutory Knowledge Graph"
            >
              <span className="text-sm">🕸️</span>
              <span className="hidden md:inline">Knowledge Graph</span>
            </button>

            {/* Settings Button */}
            <button
              onClick={() => setSettingsOpen(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#202820] bg-white border border-[#E5EAE3] rounded-xl hover:bg-[#F7F9F6] hover:border-[#64866B] transition-all shadow-subtle"
              title="Settings"
            >
              <span className="text-sm">⚙️</span>
              <span className="hidden sm:inline">Settings</span>
            </button>
          </div>
        </header>

        {/* ── 4. & 5. MAIN CHAT AREA & FIXED CHAT INPUT ── */}
        <ChatWindow
          language={language}
          speechSpeed={speechSpeed}
          autoPlay={autoPlay}
          initialQuery={queuedQuery}
          onOpenClassifier={() => setClassifierOpen(true)}
        />
      </div>

      {/* ═══════════════════ MODALS ═══════════════════ */}
      <SourcesModal isOpen={sourcesOpen} onClose={() => setSourcesOpen(false)} />
      <GraphExplorer isOpen={graphOpen} onClose={() => setGraphOpen(false)} />
      <ClassifierModal
        isOpen={classifierOpen}
        onClose={() => setClassifierOpen(false)}
        onRunCheck={(query) => setQueuedQuery(query)}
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
