/**
 * LanguageSelector — Clean dropdown for selecting response language.
 * Primary supported languages: English, Kannada, and Hindi.
 */
import { useState, useRef, useEffect } from 'react'

const LANGUAGES = [
  { code: 'en', badge: 'EN', name: 'English', native: 'English' },
  { code: 'kn', badge: 'KN', name: 'ಕನ್ನಡ', native: '(Kannada)' },
  { code: 'hi', badge: 'HI', name: 'हिन्दी', native: '(Hindi)' },
  { code: 'mr', badge: 'MR', name: 'मराठी', native: '(Marathi)' },
  { code: 'ta', badge: 'TA', name: 'தமிழ்', native: '(Tamil)' },
  { code: 'te', badge: 'TE', name: 'తెలుగు', native: '(Telugu)' },
]

export default function LanguageSelector({ value, onChange }) {
  const [isOpen, setIsOpen] = useState(false)
  const dropdownRef = useRef(null)

  const currentLang = LANGUAGES.find((l) => l.code === value) || LANGUAGES[0]

  useEffect(() => {
    function handleClickOutside(e) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setIsOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  return (
    <div className="relative inline-block" ref={dropdownRef}>
      {/* Trigger Button */}
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#173347] bg-white border border-[#CFE0EA] rounded-xl hover:bg-[#F2F8FB] hover:border-[#0E6D82] transition-all shadow-sm cursor-pointer"
        title="Select Language / ಭಾಷೆಯನ್ನು ಆಯ್ಕೆಮಾಡಿ / भाषा चुनें"
      >
        <svg
          width="14"
          height="14"
          viewBox="0 0 24 24"
          fill="none"
          stroke="#0E6D82"
          strokeWidth="2"
          className="w-3.5 h-3.5 flex-shrink-0"
        >
          <circle cx="12" cy="12" r="10" />
          <line x1="2" y1="12" x2="22" y2="12" />
          <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
        </svg>
        <span className="font-semibold text-[#173347]">{currentLang.name}</span>
        <svg
          width="12"
          height="12"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          className={`w-3 h-3 text-[#737D73] transition-transform duration-150 ${isOpen ? 'rotate-180' : ''}`}
        >
          <polyline points="6 9 12 15 18 9" />
        </svg>
      </button>

      {/* Dropdown Popover */}
      {isOpen && (
        <div className="absolute right-0 mt-1.5 w-56 bg-white border border-[#E5EAE3] rounded-2xl shadow-xl py-2 z-50 animate-in fade-in zoom-in-95 duration-100">
          <div className="px-3.5 py-1.5 text-[10px] font-bold tracking-wider text-[#737D73] uppercase border-b border-[#E5EAE3] mb-1">
            LANGUAGE / ಭಾಷೆ / भाषा
          </div>

          <div className="px-1.5 space-y-0.5 max-h-60 overflow-y-auto">
            {LANGUAGES.map((lang) => {
              const isSelected = value === lang.code
              return (
                <button
                  key={lang.code}
                  type="button"
                  onClick={() => {
                    onChange?.(lang.code)
                    setIsOpen(false)
                  }}
                  className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs text-left transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-[#E4F4FA] text-[#0F3C54] font-semibold border border-[#BCE0EF]'
                      : 'text-[#173347] hover:bg-[#F3F9FC] border border-transparent'
                  }`}
                >
                  <span
                    className={`w-6 h-4 text-[10px] font-bold rounded flex items-center justify-center flex-shrink-0 ${
                      isSelected ? 'bg-[#0E6D82] text-white' : 'bg-[#E4EFF5] text-[#4C6D80]'
                    }`}
                  >
                    {lang.badge}
                  </span>
                  <span className="flex-1">
                    {lang.name} <span className="text-[11px] text-[#5B7A8C] font-normal">{lang.native}</span>
                  </span>
                  {isSelected && (
                    <svg
                      width="14"
                      height="14"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="#0E6D82"
                      strokeWidth="2.5"
                      className="w-3.5 h-3.5 flex-shrink-0"
                    >
                      <polyline points="20 6 9 17 4 12" />
                    </svg>
                  )}
                </button>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}
