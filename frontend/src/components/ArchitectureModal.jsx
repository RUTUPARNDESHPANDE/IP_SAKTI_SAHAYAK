/**
 * ArchitectureModal — Displays the StateGraph Reasoning & Bhashini Voice Pipeline
 */
export default function ArchitectureModal({ isOpen, onClose }) {
  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm animate-in fade-in duration-150">
      <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[85vh] flex flex-col shadow-float border border-[#E5EAE3]">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#E5EAE3]">
          <div>
            <h2 className="text-sm font-bold text-[#202820] flex items-center gap-2">
              <span className="text-[#64866B]">⚡</span>
              <span>StateGraph &amp; Multilingual RAG Architecture</span>
            </h2>
            <p className="text-xs text-[#737D73]">Evidence-first statutory reasoning graph &amp; Bhashini pipeline</p>
          </div>
          <button
            onClick={onClose}
            className="text-[#737D73] hover:text-[#202820] text-sm w-8 h-8 rounded-lg flex items-center justify-center hover:bg-[#F7F9F6]"
          >
            ✕
          </button>
        </div>

        <div className="overflow-y-auto p-6 space-y-4 text-xs text-[#202820]">
          {/* Pipeline flow diagram */}
          <div className="p-4 bg-[#202820] text-[#E7F0E7] rounded-xl font-mono text-[11px] leading-relaxed overflow-x-auto shadow-subtle">
            <div className="text-[#A7D7C5] font-bold mb-2">/* Multi-Engine Statutory Reasoning Pipeline */</div>
            <div>[User Voice / Keyboard Input] (English / Kannada / Hindi)</div>
            <div className="text-[#737D73]">  │</div>
            <div>  ├─► <span className="text-[#F0D060]">Bhashini ASR Engine</span> (Converts audio to Kannada / Devanagari script)</div>
            <div>  ├─► <span className="text-[#A7D7C5]">Statutory Classifier</span> (Route to Patents Act / BDA / TKDL / FSSAI)</div>
            <div>  ├─► <span className="text-[#86efac]">Bhashini NMT Engine</span> (Cross-lingual alignment to English vector space)</div>
            <div>  ├─► <span className="text-[#dcfce7]">ChromaDB Vector Retrieval</span> (533 statutory chunks, Patents Act &amp; Rules)</div>
            <div>  ├─► <span className="text-[#F0D060]">8-Node Statutory Graph</span> (§3(p), §3(d), §6 NBA, Form 1-18, WIPO)</div>
            <div>  ├─► <span className="text-[#A7D7C5]">Gemini AI Synthesis</span> (Grounded response with legal citations)</div>
            <div>  ├─► <span className="text-[#86efac]">Bhashini NMT Target Translation</span> (Back to Kannada / Hindi)</div>
            <div>  └─► <span className="text-[#F0D060]">Bhashini TTS Speech Engine</span> (Audio synthesis in target language)</div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="p-3.5 rounded-xl border border-[#E5EAE3] bg-[#F7F9F6]">
              <h4 className="font-bold text-[#202820] mb-1.5 flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-[#64866B]" />
                <span>8 StateGraph Nodes</span>
              </h4>
              <ul className="space-y-1 text-[#737D73] list-disc list-inside">
                <li>Section 3(p) TKDL Gatekeeper</li>
                <li>Section 3(d) Efficacy Checker</li>
                <li>Section 3(e) Admixture Filter</li>
                <li>NBA Section 6 Approval Gate</li>
                <li>Form 1, 2, 3, 5, 18 Workflow</li>
                <li>18-Month Publication (§11A)</li>
                <li>WIPO PATENTSCOPE Prior Art</li>
                <li>Rule 158-B Trial Requirement</li>
              </ul>
            </div>

            <div className="p-3.5 rounded-xl border border-[#E5EAE3] bg-[#F7F9F6]">
              <h4 className="font-bold text-[#202820] mb-1.5 flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-[#64866B]" />
                <span>Bhashini Protocol</span>
              </h4>
              <ul className="space-y-1 text-[#737D73] list-disc list-inside">
                <li>ULCA WebSocket &amp; REST Pipeline</li>
                <li>ASR: English, Kannada, Hindi</li>
                <li>NMT: Bidirectional Indic translation</li>
                <li>TTS: Natural Indic voice synthesis</li>
                <li>Fallback: Native Web Speech API</li>
                <li>Audio Bitrate: 16kHz mono WAV</li>
              </ul>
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
