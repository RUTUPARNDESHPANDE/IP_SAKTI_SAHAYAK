/**
 * SourcesModal — Displays official legal references and documents:
 * - Patents Act 1970
 * - Patents Rules 2003
 * - Patent Office Practice Manual
 * - WIPO PATENTSCOPE
 * - TKDL
 * - Biological Diversity Act 2002
 */
export default function SourcesModal({ isOpen, onClose }) {
  if (!isOpen) return null

  const sources = [
    {
      title: 'The Patents Act, 1970',
      subtitle: 'Principal Indian patent statute governing patentability and grant',
      url: 'https://ipindia.gov.in/pages/patents/publications/acts',
      badge: 'Statutory Law',
      notes: 'Key sections: Section 3 (What are not inventions), Section 3(p) (Traditional knowledge exclusion), Section 6 (Who can apply), Section 10 (Contents of specifications), Section 11A (Publication), Section 25 (Opposition).',
    },
    {
      title: 'The Patents Rules, 2003',
      subtitle: 'Procedures for application filing, fees, examination, and oppositions',
      url: 'https://ipindia.gov.in/pages/patents/publications/rules',
      badge: 'Rules & Forms',
      notes: 'Form 1 (Application for patent), Form 2 (Provisional/Complete specification), Form 3, Form 5, Form 9 (Early publication), Form 18 (Request for examination), Form 26 (Power of attorney).',
    },
    {
      title: 'Manual of Patent Office Practice and Procedure',
      subtitle: 'Official CGPDTM manual explaining examination standards',
      url: 'https://www.ipindia.gov.in/frontend/pdf/patents/Manual_for_Patent_Office_Practice_and_Procedure_.pdf',
      badge: 'Patent Office Manual',
      notes: 'Contains specific examination standards for pharmaceutical compositions, synergistic herbal combinations, and analytical proof required to overcome Section 3(d) and Section 3(e).',
    },
    {
      title: 'WIPO PATENTSCOPE',
      subtitle: 'Global database with 110M+ published patent documents and claims',
      url: 'https://patentscope.wipo.int',
      badge: 'Global Prior Art',
      notes: 'Contains international patent applications under IPC class A61K36/00 (herbal formulations), Curcumin derivatives, neem extracts, and international patent claims.',
    },
    {
      title: 'Traditional Knowledge Digital Library (TKDL)',
      subtitle: 'India\'s digital repository of 2.16L+ Ayurveda, Unani, and Siddha formulations',
      url: 'https://tkdl.res.in/tkdl/langdefault/common/Home.asp?GL=Eng',
      badge: 'Traditional Knowledge',
      notes: 'Defensive database used by international patent examiners (EPO, USPTO) to identify prior art and revoke uninventive patents on traditional knowledge (e.g. Turmeric, Neem).',
    },
    {
      title: 'Biological Diversity Act, 2002',
      subtitle: 'Statutory framework on access to Indian biological resources & NBA approvals',
      url: 'https://www.indiacode.nic.in/indiacode/handle/123456789/2046?view_type=browse',
      badge: 'NBA & ABS Law',
      notes: 'Section 3 (Foreign entity access restrictions), Section 6 (Mandatory National Biodiversity Authority approval before applying for IPR on Indian bio-resources), Access & Benefit Sharing (ABS).',
    },
  ]

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm animate-in fade-in duration-150">
      <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[85vh] flex flex-col shadow-float border border-[#E5EAE3]">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#E5EAE3]">
          <div>
            <h2 className="text-sm font-bold text-[#202820] flex items-center gap-2">
              <span className="text-[#64866B]">📚</span>
              <span>Sources &amp; Statutory Legal Documents</span>
            </h2>
            <p className="text-xs text-[#737D73]">Official legal gazettes and databases referenced by IP-SAKTI Sahayak</p>
          </div>
          <button
            onClick={onClose}
            className="text-[#737D73] hover:text-[#202820] text-sm w-8 h-8 rounded-lg flex items-center justify-center hover:bg-[#F7F9F6]"
          >
            ✕
          </button>
        </div>

        {/* Content */}
        <div className="overflow-y-auto p-6 space-y-3.5">
          {sources.map((s, i) => (
            <div
              key={i}
              className="p-4 rounded-xl border border-[#E5EAE3] hover:border-[#64866B] transition-all bg-[#F7F9F6]"
            >
              <div className="flex items-start justify-between gap-3 mb-1">
                <div>
                  <h3 className="text-xs font-bold text-[#202820]">{s.title}</h3>
                  <p className="text-[11px] text-[#737D73]">{s.subtitle}</p>
                </div>
                <span className="text-[10px] font-semibold px-2.5 py-0.5 rounded-full bg-[#E7F0E7] text-[#3F5644] border border-[#C8D9C8] flex-shrink-0">
                  {s.badge}
                </span>
              </div>
              <p className="text-xs text-[#202820] my-2 leading-relaxed bg-white p-3 rounded-lg border border-[#E5EAE3]">
                {s.notes}
              </p>
              <a
                href={s.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#64866B] hover:text-[#537259]"
              >
                <span>Open Official Portal</span>
                <span>↗</span>
              </a>
            </div>
          ))}
        </div>

        {/* Footer */}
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
