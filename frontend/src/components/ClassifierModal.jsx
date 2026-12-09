/**
 * ClassifierModal — 6-Category Formulation Classifier & Prior Art Patent Screener
 */
import { useState } from 'react'

export default function ClassifierModal({ isOpen, onClose, onRunCheck }) {
  const [form, setForm] = useState({
    name: '',
    ingredients: '',
    category: '1',
    indication: '',
    deliverySystem: 'traditional',
  })

  if (!isOpen) return null

  const handleSubmit = (e) => {
    e.preventDefault()
    if (!form.name && !form.ingredients) return

    const query = `Check patentability and prior art for this Ayurvedic formulation:
Product Name: ${form.name}
Ingredients: ${form.ingredients}
Category: ${form.category}
Therapeutic Indication: ${form.indication}
Delivery Mechanism: ${form.deliverySystem}

Please perform:
1. Section 3(p) Traditional Knowledge exclusion check against TKDL
2. Section 3(d) Enhanced efficacy / non-obvious synergy assessment
3. Section 3(e) Mere admixture vs synergistic composition check
4. Biological Diversity Act 2002 NBA approval requirement
5. Relevant IPC classification (e.g. A61K 36/00) & recommendation for patent filing.`

    onRunCheck(query)
    onClose()
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm animate-in fade-in duration-150">
      <div className="bg-white rounded-2xl max-w-xl w-full max-h-[90vh] flex flex-col shadow-float border border-[#E5EAE3]">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#E5EAE3]">
          <div>
            <h2 className="text-sm font-bold text-[#202820] flex items-center gap-2">
              <span className="text-[#64866B]">⚖️</span>
              <span>6-Category Formulation Classifier &amp; Patent Screener</span>
            </h2>
            <p className="text-xs text-[#737D73]">Screen formulation eligibility against Section 3(p), 3(d) &amp; NBA laws</p>
          </div>
          <button
            onClick={onClose}
            className="text-[#737D73] hover:text-[#202820] text-sm w-8 h-8 rounded-lg flex items-center justify-center hover:bg-[#F7F9F6]"
          >
            ✕
          </button>
        </div>

        <form onSubmit={handleSubmit} className="overflow-y-auto p-6 space-y-4">
          <div>
            <label className="block text-xs font-semibold text-[#202820] mb-1">Product / Invention Name</label>
            <input
              type="text"
              required
              placeholder="e.g. Curcumin + Wintergreen Pain Relief Gel"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="w-full text-xs px-3.5 py-2.5 border border-[#E5EAE3] rounded-xl focus:outline-none focus:border-[#64866B] bg-[#F7F9F6] text-[#202820]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#202820] mb-1">Key Botanical / Active Ingredients</label>
            <textarea
              rows={3}
              required
              placeholder="List active ingredients with botanical names & quantities (e.g. Curcuma longa extract 500mg, Gaultheria procumbens oil 5%, Zingiber officinale 100mg...)"
              value={form.ingredients}
              onChange={(e) => setForm({ ...form, ingredients: e.target.value })}
              className="w-full text-xs px-3.5 py-2.5 border border-[#E5EAE3] rounded-xl focus:outline-none focus:border-[#64866B] bg-[#F7F9F6] text-[#202820]"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#202820] mb-1">Statutory Category</label>
              <select
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className="w-full text-xs px-3 py-2 border border-[#E5EAE3] rounded-xl focus:outline-none focus:border-[#64866B] bg-[#F7F9F6] text-[#202820]"
              >
                <option value="1">Category 1: Classical Shastric Formulation</option>
                <option value="2">Category 2: Proprietary Ayurvedic Medicine</option>
                <option value="3">Category 3: Novel Synergistic Extract Combination</option>
                <option value="4">Category 4: Enhanced Bioavailability Delivery System</option>
                <option value="5">Category 5: FSSAI Ayurveda Aahar Dietary Product</option>
                <option value="6">Category 6: Cosmetic / Topical Herbal Composition</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#202820] mb-1">Delivery Mechanism</label>
              <select
                value={form.deliverySystem}
                onChange={(e) => setForm({ ...form, deliverySystem: e.target.value })}
                className="w-full text-xs px-3 py-2 border border-[#E5EAE3] rounded-xl focus:outline-none focus:border-[#64866B] bg-[#F7F9F6] text-[#202820]"
              >
                <option value="traditional">Traditional Oral (Churna, Vati, Asava)</option>
                <option value="nano">Nanoparticle / Liposomal Carrier</option>
                <option value="topical">Transdermal / Topical Gel</option>
                <option value="sustained">Controlled / Sustained Release</option>
                <option value="extract">Purified Standardized Extract</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#202820] mb-1">Claimed Therapeutic Indication</label>
            <input
              type="text"
              placeholder="e.g. Anti-inflammatory joint pain, wound healing, respiratory health"
              value={form.indication}
              onChange={(e) => setForm({ ...form, indication: e.target.value })}
              className="w-full text-xs px-3.5 py-2.5 border border-[#E5EAE3] rounded-xl focus:outline-none focus:border-[#64866B] bg-[#F7F9F6] text-[#202820]"
            />
          </div>

          <div className="p-3.5 bg-[#E7F0E7] rounded-xl border border-[#C8D9C8] text-xs text-[#3F5644] leading-relaxed">
            <strong>⚠️ Section 3(p) Guidance:</strong> Formulations that replicate classical Shastric texts documented in the TKDL cannot be patented. To overcome Section 3(p), the application must substantiate synergistic efficacy data, novel extraction methodology, or improved drug delivery.
          </div>

          <div className="pt-2 flex justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-[#202820] bg-white border border-[#E5EAE3] rounded-xl hover:bg-[#F7F9F6]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 text-xs font-semibold text-white bg-[#64866B] rounded-xl hover:bg-[#537259] shadow-subtle"
            >
              Run Patent &amp; Prior Art Check
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
