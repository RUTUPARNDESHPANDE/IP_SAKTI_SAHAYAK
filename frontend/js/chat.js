/**
 * IP SHAKTI SAHAYAK — Chat Rendering Module
 * Handles: message bubbles, typing indicator, markdown rendering
 */

// ── Append User Message ─────────────────────────────────────
function appendUserMessage(text) {
  const container = document.getElementById('chatMessages');
  const time = getCurrentTime();

  const wrapper = document.createElement('div');
  wrapper.className = 'message-wrapper user-message';
  wrapper.innerHTML = `
    <div class="user-avatar-img">👤</div>
    <div class="message-bubble user-bubble">
      <div class="bubble-text">${escapeHtml(text)}</div>
      <div class="message-meta">
        <span class="message-time">${time}</span>
        <span style="font-size:0.65rem;color:rgba(255,255,255,0.5)">
          ${AppState.currentLanguage.toUpperCase()}
        </span>
      </div>
    </div>
  `;
  container.appendChild(wrapper);
  scrollToBottom();

  // Add to history
  addToHistory('user', text);
}

// ── Append Bot Message ──────────────────────────────────────
function appendBotMessage(markdownText, sources = [], audioBase64 = null) {
  const container = document.getElementById('chatMessages');
  const time = getCurrentTime();
  const msgId = 'msg_' + Date.now();

  // Convert markdown to HTML
  const htmlContent = renderMarkdown(markdownText);

  // Build sources HTML
  let sourcesHtml = '';
  if (sources && sources.length > 0) {
    sourcesHtml = `
      <div class="sources-badge">
        ${sources.map(s => `<span class="source-tag">📌 ${escapeHtml(s)}</span>`).join('')}
      </div>`;
  }

  const wrapper = document.createElement('div');
  wrapper.className = 'message-wrapper bot-message';
  wrapper.id = msgId;
  wrapper.innerHTML = `
    <div class="bot-avatar-img">🏛️</div>
    <div class="message-bubble bot-bubble">
      <div class="bubble-text">${htmlContent}</div>
      ${sourcesHtml}
      <div class="message-meta">
        <span class="message-time">${time}</span>
        <button class="speak-btn" onclick="speakMessage('${msgId}')">🔊 Listen</button>
      </div>
    </div>
  `;
  container.appendChild(wrapper);
  scrollToBottom();

  // Store raw text for TTS
  wrapper.dataset.rawText = markdownText;

  // Add to history
  addToHistory('assistant', markdownText);

  // Auto-play audio if available and enabled
  const autoPlay = document.getElementById('autoPlayAudio');
  if (audioBase64 && autoPlay && autoPlay.checked) {
    playAudioBase64(audioBase64);
  }
}

// ── Typing Indicator ────────────────────────────────────────
function appendTypingIndicator() {
  const container = document.getElementById('chatMessages');
  const id = 'typing_' + Date.now();

  const wrapper = document.createElement('div');
  wrapper.className = 'message-wrapper bot-message';
  wrapper.id = id;
  wrapper.innerHTML = `
    <div class="bot-avatar-img">🏛️</div>
    <div class="typing-indicator">
      <div class="typing-dot"></div>
      <div class="typing-dot"></div>
      <div class="typing-dot"></div>
    </div>
  `;
  container.appendChild(wrapper);
  scrollToBottom();
  return id;
}

function removeTypingIndicator(id) {
  const el = document.getElementById(id);
  if (el) el.remove();
}

// ── Speak Message via Bhashini TTS ─────────────────────────
async function speakMessage(msgId) {
  const wrapper = document.getElementById(msgId);
  if (!wrapper) return;

  const rawText = wrapper.dataset.rawText || '';
  const plainText = stripMarkdown(rawText).substring(0, 500); // limit length

  if (!plainText) return;

  const btn = wrapper.querySelector('.speak-btn');
  if (btn) {
    btn.textContent = '🔊 Playing...';
    btn.disabled = true;
  }

  try {
    // Try Bhashini TTS via backend
    const res = await fetch(`${AppState.backendUrl}/tts`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        text: plainText,
        language: AppState.currentLanguage,
        speed: parseFloat(document.getElementById('speechSpeed').value),
      }),
      signal: AbortSignal.timeout(15000),
    });

    if (res.ok) {
      const data = await res.json();
      await playAudioBase64(data.audio_base64);
    } else {
      // Fallback: browser Web Speech API
      browserSpeak(plainText, AppState.currentLanguage);
    }
  } catch {
    // Fallback: browser Web Speech API
    browserSpeak(plainText, AppState.currentLanguage);
  } finally {
    if (btn) {
      btn.textContent = '🔊 Listen';
      btn.disabled = false;
    }
  }
}

// ── Browser Speech Fallback ─────────────────────────────────
function browserSpeak(text, lang) {
  if (!('speechSynthesis' in window)) {
    showToast('⚠️ Speech synthesis not supported in this browser', 2000);
    return;
  }

  const langMap = { en: 'en-IN', hi: 'hi-IN', kn: 'kn-IN' };
  window.speechSynthesis.cancel();

  const utterance = new SpeechSynthesisUtterance(text.substring(0, 300));
  utterance.lang = langMap[lang] || 'en-IN';
  utterance.rate = parseFloat(document.getElementById('speechSpeed').value);
  utterance.pitch = 1;

  window.speechSynthesis.speak(utterance);
  showToast('🔊 Using browser speech (Bhashini offline)', 2000);
}

// ── Play Audio from Base64 ──────────────────────────────────
async function playAudioBase64(base64) {
  try {
    const bytes = atob(base64);
    const buffer = new ArrayBuffer(bytes.length);
    const view = new Uint8Array(buffer);
    for (let i = 0; i < bytes.length; i++) view[i] = bytes.charCodeAt(i);

    const blob = new Blob([buffer], { type: 'audio/wav' });
    const url = URL.createObjectURL(blob);

    const audio = new Audio(url);
    audio.playbackRate = parseFloat(document.getElementById('speechSpeed').value);
    await audio.play();

    audio.onended = () => URL.revokeObjectURL(url);
  } catch (err) {
    console.error('Audio play error:', err);
  }
}

// ── Markdown → HTML Renderer ────────────────────────────────
function renderMarkdown(text) {
  if (!text) return '';

  let html = escapeHtml(text);

  // Headers
  html = html.replace(/^### (.+)$/gm, '<h4>$1</h4>');
  html = html.replace(/^## (.+)$/gm, '<h3>$1</h3>');
  html = html.replace(/^# (.+)$/gm, '<h2>$1</h2>');

  // Bold and italic
  html = html.replace(/\*\*\*(.+?)\*\*\*/g, '<strong><em>$1</em></strong>');
  html = html.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
  html = html.replace(/\*(.+?)\*/g, '<em>$1</em>');

  // Code blocks
  html = html.replace(/```[\w]*\n([\s\S]*?)```/g, '<pre><code>$1</code></pre>');
  html = html.replace(/`([^`]+)`/g, '<code>$1</code>');

  // Blockquotes
  html = html.replace(/^&gt; (.+)$/gm, '<blockquote>$1</blockquote>');

  // Unordered lists
  html = html.replace(/^\- (.+)$/gm, '<li>$1</li>');
  html = html.replace(/^• (.+)$/gm, '<li>$1</li>');
  html = html.replace(/(<li>.*<\/li>\n?)+/g, '<ul>$&</ul>');

  // Numbered lists
  html = html.replace(/^\d+\. (.+)$/gm, '<li>$1</li>');

  // Links
  html = html.replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>');

  // Horizontal rule
  html = html.replace(/^---$/gm, '<hr style="border-color:rgba(212,175,55,0.2);margin:10px 0"/>');

  // Line breaks
  html = html.replace(/\n\n/g, '</p><p>');
  html = html.replace(/\n/g, '<br/>');
  html = `<p>${html}</p>`;

  // Fix nested p tags
  html = html.replace(/<p>(<h[234]>)/g, '$1');
  html = html.replace(/(<\/h[234]>)<\/p>/g, '$1');
  html = html.replace(/<p>(<ul>)/g, '$1');
  html = html.replace(/(<\/ul>)<\/p>/g, '$1');
  html = html.replace(/<p>(<pre>)/g, '$1');
  html = html.replace(/(<\/pre>)<\/p>/g, '$1');
  html = html.replace(/<p>(<blockquote>)/g, '$1');
  html = html.replace(/(<\/blockquote>)<\/p>/g, '$1');
  html = html.replace(/<p>(<hr)/g, '$1');

  return html;
}

// ── Strip Markdown for TTS ──────────────────────────────────
function stripMarkdown(text) {
  return text
    .replace(/#{1,6}\s+/g, '')
    .replace(/\*{1,3}([^*]+)\*{1,3}/g, '$1')
    .replace(/```[\s\S]*?```/g, '')
    .replace(/`[^`]+`/g, '')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/^[-•]\s+/gm, '')
    .replace(/^\d+\.\s+/gm, '')
    .replace(/^>\s+/gm, '')
    .replace(/---/g, '')
    .replace(/\n{2,}/g, '. ')
    .replace(/\n/g, ' ')
    .trim();
}

// ── Escape HTML ─────────────────────────────────────────────
function escapeHtml(text) {
  const div = document.createElement('div');
  div.appendChild(document.createTextNode(text || ''));
  return div.innerHTML;
}

// ── Scroll to bottom ────────────────────────────────────────
function scrollToBottom() {
  const container = document.getElementById('chatMessages');
  container.scrollTop = container.scrollHeight;
}

// ── Current Time ────────────────────────────────────────────
function getCurrentTime() {
  return new Date().toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
}
