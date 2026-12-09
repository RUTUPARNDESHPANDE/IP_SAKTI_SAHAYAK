/**
 * IP SHAKTI SAHAYAK — Main Application Logic
 * Handles: state management, API calls, chat coordination
 */

// ── App State ──────────────────────────────────────────────
const AppState = {
  currentLanguage: 'en',          // 'en' | 'hi' | 'kn'
  isLoading: false,
  voiceActive: false,
  chatHistory: [],
  backendUrl: 'http://localhost:8000',  // FastAPI backend
};

// Language metadata
const LANG_META = {
  en: { label: 'English',  badge: 'EN', placeholder: 'Type your patent question here...' },
  hi: { label: 'हिंदी',    badge: 'HI', placeholder: 'अपना पेटेंट प्रश्न यहाँ टाइप करें...' },
  kn: { label: 'ಕನ್ನಡ',   badge: 'KN', placeholder: 'ನಿಮ್ಮ ಪೇಟೆಂಟ್ ಪ್ರಶ್ನೆ ಟೈಪ್ ಮಾಡಿ...' },
};

// ── Initialization ─────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  checkBackendConnection();
  document.getElementById('userInput').focus();
});

async function checkBackendConnection() {
  try {
    const res = await fetch(`${AppState.backendUrl}/health`, { signal: AbortSignal.timeout(3000) });
    if (res.ok) {
      showToast('✅ Connected to IP SHAKTI SAHAYAK backend', 2500);
    }
  } catch {
    showToast('⚠️ Backend offline — using demo mode', 3500);
  }
}

// ── Language Selection ──────────────────────────────────────
function setLanguage(lang) {
  AppState.currentLanguage = lang;

  // Update pills
  document.querySelectorAll('.lang-pill').forEach(pill => {
    pill.classList.toggle('active', pill.dataset.lang === lang);
  });

  // Update input badge
  document.getElementById('inputLangBadge').textContent = LANG_META[lang].badge;

  // Update textarea placeholder
  const textarea = document.getElementById('userInput');
  const meta = LANG_META[lang];
  textarea.placeholder = meta.placeholder +
    (lang === 'en' ? ' | ನಿಮ್ಮ ಪ್ರಶ್ನೆ ಟೈಪ್ ಮಾಡಿ... | अपना प्रश्न यहाँ टाइप करें...' :
     lang === 'hi' ? ' | Type your question... | ನಿಮ್ಮ ಪ್ರಶ್ನೆ...' :
                     ' | Type your question... | अपना प्रश्न...');

  showToast(`🌐 Language set to ${meta.label}`, 1500);
  updateVoiceSettings();
}

// ── Auto-resize Textarea ────────────────────────────────────
function autoResize(el) {
  el.style.height = 'auto';
  el.style.height = Math.min(el.scrollHeight, 160) + 'px';
}

// ── Keyboard handler ────────────────────────────────────────
function handleKeyDown(event) {
  if (event.key === 'Enter' && !event.shiftKey) {
    event.preventDefault();
    sendMessage();
  }
}

// ── Send Message ────────────────────────────────────────────
async function sendMessage() {
  const textarea = document.getElementById('userInput');
  const userText = textarea.value.trim();
  if (!userText || AppState.isLoading) return;

  // Clear input
  textarea.value = '';
  textarea.style.height = 'auto';

  // Render user message
  appendUserMessage(userText);

  // Show typing indicator
  const typingId = appendTypingIndicator();

  AppState.isLoading = true;
  document.getElementById('sendBtn').disabled = true;

  try {
    const response = await callRAGAPI(userText, AppState.currentLanguage);
    removeTypingIndicator(typingId);
    appendBotMessage(response.answer, response.sources || [], response.audio_base64);
  } catch (error) {
    removeTypingIndicator(typingId);
    const fallback = getDemoResponse(userText, AppState.currentLanguage);
    appendBotMessage(fallback, ['Demo Mode — Backend not connected'], null);
  } finally {
    AppState.isLoading = false;
    document.getElementById('sendBtn').disabled = false;
    textarea.focus();
  }
}

// ── Quick Query Shortcut ────────────────────────────────────
function sendQuickQuery(query) {
  const textarea = document.getElementById('userInput');
  textarea.value = query;
  autoResize(textarea);
  sendMessage();
}

// ── Patent Checker ──────────────────────────────────────────
function checkPatent() {
  const name        = document.getElementById('productName').value.trim();
  const ingredients = document.getElementById('productIngredients').value.trim();
  const use         = document.getElementById('productUse').value.trim();
  const type        = document.getElementById('productType').value;

  if (!name && !ingredients) {
    showToast('⚠️ Please enter product name or ingredients', 2000);
    return;
  }

  let query = `Check if the following product/formulation has been previously patented in India or internationally:\n`;
  if (name)        query += `\nProduct Name: ${name}`;
  if (ingredients) query += `\nKey Ingredients: ${ingredients}`;
  if (use)         query += `\nIntended Use: ${use}`;
  if (type)        query += `\nProduct Type: ${type}`;
  query += `\n\nPlease:\n1. Search for similar existing patents (Indian and WIPO)\n2. Identify potential conflicts\n3. Assess patentability\n4. Provide recommendations`;

  sendQuickQuery(query);
}

// ── RAG API Call ────────────────────────────────────────────
async function callRAGAPI(query, language) {
  const res = await fetch(`${AppState.backendUrl}/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      query,
      language,
      history: AppState.chatHistory.slice(-6),  // last 3 exchanges
    }),
    signal: AbortSignal.timeout(60000),
  });

  if (!res.ok) throw new Error(`API error: ${res.status}`);
  return res.json();
}

// ── Voice Input from Bhashini (triggered by voice.js) ──────
function onVoiceTranscript(text, lang) {
  const textarea = document.getElementById('userInput');
  textarea.value = text;
  autoResize(textarea);

  // Auto-send if transcript is complete
  if (text.length > 3) {
    setTimeout(() => sendMessage(), 500);
  }
}

// ── Voice Settings Update ───────────────────────────────────
function updateVoiceSettings() {
  if (window.BhashiniVoice) {
    BhashiniVoice.setLanguage(AppState.currentLanguage);
  }
}

function updateSpeedLabel(slider) {
  document.getElementById('speedLabel').textContent = parseFloat(slider.value).toFixed(1) + 'x';
  if (window.BhashiniVoice) {
    BhashiniVoice.setSpeed(parseFloat(slider.value));
  }
}

// ── Demo Responses (offline fallback) ──────────────────────
function getDemoResponse(query, lang) {
  const q = query.toLowerCase();

  const responses = {
    en: {
      patent_apply: `## How to Apply for a Patent in India 📋

**Step 1: Prior Art Search**
Before filing, search existing patents to ensure your invention is novel.
- Search at [IP India Patent Search](https://ipindiaservices.gov.in/PatentSearch)
- Search [WIPO PATENTSCOPE](https://patentscope.wipo.int)

**Step 2: Prepare Specification**
Under **Section 10** of the Patents Act, 1970, you need:
- **Title** of the invention
- **Field** of the invention
- **Background** / prior art
- **Detailed description** with examples
- **Claims** (the legal protection scope)
- **Abstract** (not more than 150 words)
- **Drawings** (if applicable)

**Step 3: File the Application**
- **Form 1**: Application for patent
- **Form 2**: Provisional/Complete specification
- **Form 3**: Statement & undertaking (Section 8)
- **Form 5**: Declaration as to inventorship

**Step 4: Publication**
Per **Section 11A**, applications are published after **18 months** from filing date.

**Step 5: Request Examination**
File **Form 18** (Request for Examination) within 48 months of filing.

**Step 6: Respond to FER**
Respond to First Examination Report within 6 months (extendable by 3 months).

**Step 7: Grant**
If objections are cleared, patent is **granted and sealed**. 🏆

> ⚠️ Note: This is informational guidance only. Consult a registered Patent Agent for legal advice.`,

      section3: `## Section 3 — Non-Patentable Inventions (Patents Act, 1970) ⚖️

Under **Section 3**, the following are **NOT patentable** in India:

**§3(a)** — An invention contrary to natural laws (e.g., perpetual motion machines)

**§3(b)** — Inventions against public order, morality, or prejudicial to human/animal/plant life

**§3(c)** — Discovery of a living thing or non-living substance in nature

**§3(d)** — New forms of known substances without enhanced efficacy (the famous Novartis/Gleevec ruling)

**§3(e)** — Mixtures of known compounds (mere aggregation)

**§3(i)** — Medical treatments on human/animal body (surgical/therapeutic/diagnostic methods)

**§3(j)** — Plants and animals in whole or part, biological processes for production

**§3(k)** — Mathematical methods, business methods, algorithms, computer programs *per se*

**§3(p)** — ⚠️ **Traditional knowledge** — An invention which is essentially or traditionally known in any community

> 🌿 **Ayurveda Impact**: Most traditional Ayurvedic formulations documented in TKDL cannot be patented under §3(p).`,

      tkdl: `## TKDL — Traditional Knowledge Digital Library 🛡️

The **Traditional Knowledge Digital Library (TKDL)** is India's initiative to prevent **biopiracy** of traditional medicinal knowledge.

**What TKDL Contains:**
- 2.16+ lakh formulations from Ayurveda, Unani, Siddha, Yoga & Naturopathy
- Transcribed from 900 books in Indian languages into modern scientific formats
- Available in 5 languages: English, German, French, Spanish, Japanese

**How It Prevents Biopiracy:**
- Patent offices worldwide (EPO, USPTO, JPO) have access agreements with TKDL
- Examiners search TKDL as prior art before granting patents
- Famous cases: Turmeric patent (1997), Neem patent — both revoked using TKDL data

**Section 3(p) Connection:**
If a formulation is documented in TKDL, it falls under **Section 3(p)** and cannot be patented as a "new" invention.

**Access:**
- Public info: [tkdl.res.in](https://tkdl.res.in)
- Full database: Restricted to patent offices under formal agreements`
    },

    hi: {
      default: `## IP SHAKTI SAHAYAK — हिंदी में पेटेंट जानकारी 🏛️

आपका प्रश्न प्राप्त हुआ। **बैकएंड सर्वर** से कनेक्ट होने पर मैं विस्तृत उत्तर दूंगा।

**त्वरित जानकारी:**

🔹 **भारत में पेटेंट कानून:** पेटेंट अधिनियम, 1970
🔹 **आवेदन:** IP India पोर्टल (ipindia.gov.in)
🔹 **पारंपरिक ज्ञान:** धारा 3(p) के तहत आयुर्वेदिक फॉर्मूलेशन को पेटेंट नहीं मिलता
🔹 **TKDL:** पारंपरिक ज्ञान डिजिटल लाइब्रेरी — बायोपाइरेसी रोकती है

> अधिक जानकारी के लिए अंग्रेजी में प्रश्न पूछें या बैकएंड से कनेक्ट करें।`
    },

    kn: {
      default: `## IP SHAKTI SAHAYAK — ಕನ್ನಡದಲ್ಲಿ ಪೇಟೆಂಟ್ ಮಾಹಿತಿ 🏛️

ನಿಮ್ಮ ಪ್ರಶ್ನೆ ಸ್ವೀಕರಿಸಲಾಗಿದೆ। **ಬ್ಯಾಕೆಂಡ್ ಸರ್ವರ್** ಸಂಪರ್ಕಿಸಿದಾಗ ವಿಸ್ತಾರವಾದ ಉತ್ತರ ನೀಡುತ್ತೇನೆ.

**ತ್ವರಿತ ಮಾಹಿತಿ:**

🔹 **ಭಾರತದ ಪೇಟೆಂಟ್ ಕಾನೂನು:** ಪೇಟೆಂಟ್ ಅಧಿನಿಯಮ, 1970
🔹 **ಅರ್ಜಿ:** IP India ಪೋರ್ಟಲ್ (ipindia.gov.in)
🔹 **ಸಾಂಪ್ರದಾಯಿಕ ಜ್ಞಾನ:** ಸೆಕ್ಷನ್ 3(p) ಅಡಿ ಆಯುರ್ವೇದ ಸೂತ್ರೀಕರಣಗಳಿಗೆ ಪೇಟೆಂಟ್ ಸಿಗುವುದಿಲ್ಲ
🔹 **TKDL:** ಸಾಂಪ್ರದಾಯಿಕ ಜ್ಞಾನ ಡಿಜಿಟಲ್ ಲೈಬ್ರರಿ

> ಹೆಚ್ಚಿನ ಮಾಹಿತಿಗಾಗಿ ಬ್ಯಾಕೆಂಡ್ ಸಂಪರ್ಕಿಸಿ.`
    }
  };

  if (lang === 'hi') return responses.hi.default;
  if (lang === 'kn') return responses.kn.default;

  // English smart matching
  if (q.includes('apply') || q.includes('step') || q.includes('how to') || q.includes('file')) {
    return responses.en.patent_apply;
  }
  if (q.includes('section 3') || q.includes('non-patent') || q.includes('cannot be patent')) {
    return responses.en.section3;
  }
  if (q.includes('tkdl') || q.includes('biopiracy') || q.includes('traditional knowledge')) {
    return responses.en.tkdl;
  }

  return `## IP SHAKTI SAHAYAK Response 🏛️

Thank you for your question about: **"${query.substring(0, 80)}..."**

I'm currently running in **Demo Mode** (backend not connected). To get full AI-powered answers with:
- 📚 RAG-based retrieval from Patents Act, WIPO data, TKDL
- 🌐 Multilingual responses in Kannada, Hindi & English  
- 🔊 Voice output via Bhashini TTS

**Please start the backend server:**
\`\`\`bash
cd backend
pip install -r requirements.txt
python main.py
\`\`\`

**Meanwhile, here are key resources:**
- 🏛️ [IP India — Patent Acts](https://ipindia.gov.in/pages/patents/publications/acts)
- 🌐 [WIPO PATENTSCOPE Search](https://patentscope.wipo.int)
- 🌿 [TKDL — Traditional Knowledge](https://tkdl.res.in)
- 📜 [Biological Diversity Act](https://www.indiacode.nic.in/indiacode/handle/123456789/2046)`;
}

// ── Utility: Voice toggle bridge ───────────────────────────
function toggleVoiceInput() {
  if (AppState.voiceActive) {
    stopVoiceInput();
  } else {
    startVoiceInput();
  }
}

// ── Toast Notification ──────────────────────────────────────
function showToast(message, duration = 2500) {
  const toast = document.getElementById('toast');
  toast.textContent = message;
  toast.classList.add('show');
  setTimeout(() => toast.classList.remove('show'), duration);
}

// ── Loading Overlay ─────────────────────────────────────────
function showLoading(text = 'Searching knowledge base...') {
  document.getElementById('loadingText').textContent = text;
  document.getElementById('loadingOverlay').style.display = 'flex';
}

function hideLoading() {
  document.getElementById('loadingOverlay').style.display = 'none';
}

// ── History management ──────────────────────────────────────
function addToHistory(role, content) {
  AppState.chatHistory.push({ role, content });
  if (AppState.chatHistory.length > 20) {
    AppState.chatHistory.splice(0, 2);  // remove oldest pair
  }
}
