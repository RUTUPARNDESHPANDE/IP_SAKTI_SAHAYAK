/**
 * JurisdictionSelector — India or International.
 */
export default function JurisdictionSelector({ value, onChange, t }) {
  const options = [
    { code: 'india', label: t('jurisdictionOptions.india') },
    { code: 'international', label: t('jurisdictionOptions.international') },
  ]

  return (
    <div className="flex items-center gap-2">
      <span className="text-sm font-medium text-gray-600">{t('jurisdiction')}:</span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="text-sm border border-gray-200 rounded-lg px-2 py-1.5
                   bg-white text-gray-700 focus:outline-none focus:ring-2
                   focus:ring-sakti-400"
      >
        {options.map((opt) => (
          <option key={opt.code} value={opt.code}>{opt.label}</option>
        ))}
      </select>
    </div>
  )
}
