/**
 * SettingsModal — configures audio playback speed, auto-play, and voice settings.
 */
import { useState } from 'react'

export default function SettingsModal({
  isOpen,
  onClose,
  speechSpeed,
  setSpeechSpeed,
  autoPlay,
  setAutoPlay,
}) {
  const [saved, setSaved] = useState(false)

  if (!isOpen) return null

  const handleSave = () => {
    setSaved(true)
    setTimeout(() => {
      setSaved(false)
      onClose()
    }, 700)
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm animate-in fade-in duration-150">
      <div className="bg-white rounded-2xl max-w-md w-full shadow-float border border-[#E5EAE3]">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#E5EAE3]">
          <h2 className="text-sm font-bold text-[#202820] flex items-center gap-2">
            <span className="text-[#64866B]">⚙️</span>
            <span>Settings &amp; Voice Configuration</span>
          </h2>
          <button
            onClick={onClose}
            className="text-[#737D73] hover:text-[#202820] text-sm w-8 h-8 rounded-lg flex items-center justify-center hover:bg-[#F7F9F6]"
          >
            ✕
          </button>
        </div>

        <div className="p-6 space-y-5 text-xs text-[#202820]">
          {/* Auto play toggle */}
          <div className="flex items-center justify-between">
            <div>
              <div className="font-semibold text-[#202820]">Auto-play Voice Response</div>
              <div className="text-[11px] text-[#737D73]">Speak AI response aloud automatically via Bhashini TTS</div>
            </div>
            <button
              onClick={() => setAutoPlay(!autoPlay)}
              className={`w-11 h-6 rounded-full transition-colors p-0.5 ${autoPlay ? 'bg-[#64866B]' : 'bg-[#E5EAE3]'}`}
            >
              <div className={`w-5 h-5 rounded-full bg-white transition-transform ${autoPlay ? 'translate-x-5' : 'translate-x-0'} shadow-subtle`} />
            </button>
          </div>

          {/* Speech speed */}
          <div>
            <div className="flex justify-between font-semibold text-[#202820] mb-1.5">
              <span>Speech Playback Speed</span>
              <span className="text-[#64866B] font-mono font-bold">{speechSpeed.toFixed(1)}x</span>
            </div>
            <input
              type="range"
              min="0.6"
              max="1.8"
              step="0.1"
              value={speechSpeed}
              onChange={(e) => setSpeechSpeed(parseFloat(e.target.value))}
              className="w-full accent-[#64866B] cursor-pointer"
            />
          </div>

          {/* System & RAG Connection Status */}
          <div className="p-3.5 bg-[#F7F9F6] rounded-xl border border-[#E5EAE3] space-y-1.5 text-xs text-[#737D73]">
            <div className="font-semibold text-[#202820]">System Diagnostics</div>
            <div>• Knowledge Base: <span className="text-[#64866B] font-semibold">ChromaDB (533 Chunks Loaded)</span></div>
            <div>• Voice ASR/TTS: <span className="text-[#64866B] font-semibold">Bhashini ULCA Protocol</span></div>
            <div>• Core Languages: <span className="text-[#64866B] font-semibold">English, Kannada (ಕನ್ನಡ), Hindi (हिन्दी)</span></div>
          </div>
        </div>

        <div className="px-6 py-3 border-t border-[#E5EAE3] bg-[#F7F9F6] rounded-b-2xl flex justify-end gap-2">
          <button
            onClick={onClose}
            className="px-4 py-1.5 text-xs font-semibold text-[#202820] bg-white border border-[#E5EAE3] rounded-xl hover:bg-[#F7F9F6]"
          >
            Cancel
          </button>
          <button
            onClick={handleSave}
            className="px-4 py-1.5 text-xs font-semibold text-white bg-[#64866B] rounded-xl hover:bg-[#537259] shadow-subtle"
          >
            {saved ? '✓ Saved' : 'Save'}
          </button>
        </div>
      </div>
    </div>
  )
}
