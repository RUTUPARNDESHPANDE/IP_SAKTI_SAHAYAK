/**
 * IP SHAKTI SAHAYAK — Bhashini Voice Integration
 * Handles: ASR (Speech→Text), TTS (Text→Speech), language detection
 * Bhashini API Docs: https://bhashini.gov.in/ulca/services
 */

// ── Bhashini Configuration ─────────────────────────────────
const BhashiniVoice = {
  // These are set via backend proxy to protect API keys
  backendUrl: AppState.backendUrl,
  currentLanguage: 'en',
  speed: 1.0,
  mediaRecorder: null,
  audioChunks: [],
  isRecording: false,
  stream: null,

  // Language codes for Bhashini
  langCodes: {
    en: 'en',
    hi: 'hi',
    kn: 'kn',
  },

  setLanguage(lang) {
    this.currentLanguage = lang;
  },

  setSpeed(speed) {
    this.speed = speed;
  },

  // ── Start Recording ───────────────────────────────────────
  async startRecording() {
    if (this.isRecording) return;

    try {
      this.stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          sampleRate: 16000,
          channelCount: 1,
          echoCancellation: true,
          noiseSuppression: true,
        }
      });

      this.audioChunks = [];
      this.mediaRecorder = new MediaRecorder(this.stream, {
        mimeType: MediaRecorder.isTypeSupported('audio/webm') ? 'audio/webm' : 'audio/ogg',
      });

      this.mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) this.audioChunks.push(e.data);
      };

      this.mediaRecorder.onstop = async () => {
        await this.processAudio();
      };

      this.mediaRecorder.start(250);  // collect in 250ms chunks
      this.isRecording = true;

      // Update UI
      this.showVoiceIndicator();

    } catch (err) {
      if (err.name === 'NotAllowedError') {
        showToast('🎙️ Microphone permission denied. Please allow microphone access.', 3000);
      } else if (err.name === 'NotFoundError') {
        showToast('🎙️ No microphone found. Please connect a microphone.', 3000);
      } else {
        showToast(`🎙️ Microphone error: ${err.message}`, 3000);
        // Fallback to Web Speech API
        this.startWebSpeechFallback();
      }
    }
  },

  // ── Stop Recording ────────────────────────────────────────
  stopRecording() {
    if (!this.isRecording || !this.mediaRecorder) return;

    this.mediaRecorder.stop();
    this.isRecording = false;

    if (this.stream) {
      this.stream.getTracks().forEach(track => track.stop());
      this.stream = null;
    }

    this.hideVoiceIndicator();
  },

  // ── Process Audio → Bhashini ASR ─────────────────────────
  async processAudio() {
    if (this.audioChunks.length === 0) return;

    const audioBlob = new Blob(this.audioChunks, { type: 'audio/webm' });
    const base64Audio = await this.blobToBase64(audioBlob);

    document.getElementById('voiceStatus').textContent = '⏳ Processing speech...';
    document.getElementById('voiceIndicator').style.display = 'flex';

    try {
      // Send to backend which calls Bhashini ASR API
      const res = await fetch(`${this.backendUrl}/asr`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          audio_base64: base64Audio,
          language: this.currentLanguage,
          format: 'webm',
        }),
        signal: AbortSignal.timeout(20000),
      });

      if (res.ok) {
        const data = await res.json();
        const transcript = data.transcript || '';
        if (transcript) {
          onVoiceTranscript(transcript, this.currentLanguage);
          showToast(`🎙️ Heard: "${transcript.substring(0, 40)}..."`, 2000);
        } else {
          showToast('🎙️ Could not understand. Please try again.', 2500);
        }
      } else {
        // Fallback: Web Speech API
        this.startWebSpeechFallback();
      }
    } catch {
      // Fallback: Web Speech API
      this.startWebSpeechFallback();
    } finally {
      this.hideVoiceIndicator();
    }
  },

  // ── Web Speech API Fallback ───────────────────────────────
  startWebSpeechFallback() {
    if (!('webkitSpeechRecognition' in window || 'SpeechRecognition' in window)) {
      showToast('🎙️ Voice input not supported in this browser. Please type your question.', 3500);
      return;
    }

    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    const recognition = new SpeechRecognition();

    const langMap = { en: 'en-IN', hi: 'hi-IN', kn: 'kn-IN' };
    recognition.lang = langMap[this.currentLanguage] || 'en-IN';
    recognition.continuous = false;
    recognition.interimResults = true;
    recognition.maxAlternatives = 1;

    recognition.onstart = () => {
      this.showVoiceIndicator();
      showToast('🎙️ Listening via browser speech (Bhashini offline)...', 2000);
    };

    recognition.onresult = (event) => {
      let interimTranscript = '';
      let finalTranscript = '';

      for (let i = event.resultIndex; i < event.results.length; i++) {
        const transcript = event.results[i][0].transcript;
        if (event.results[i].isFinal) {
          finalTranscript += transcript;
        } else {
          interimTranscript += transcript;
        }
      }

      // Show interim in textarea
      if (interimTranscript) {
        document.getElementById('userInput').value = interimTranscript;
      }

      // On final result, send
      if (finalTranscript) {
        onVoiceTranscript(finalTranscript, this.currentLanguage);
      }
    };

    recognition.onerror = (event) => {
      this.hideVoiceIndicator();
      const errors = {
        'no-speech':     '🎙️ No speech detected. Please try again.',
        'audio-capture': '🎙️ No microphone. Please connect one.',
        'not-allowed':   '🎙️ Microphone access denied.',
      };
      showToast(errors[event.error] || `🎙️ Speech error: ${event.error}`, 2500);
    };

    recognition.onend = () => {
      this.hideVoiceIndicator();
    };

    recognition.start();
    this._recognition = recognition;  // store for stopping
  },

  stopWebSpeech() {
    if (this._recognition) {
      this._recognition.stop();
      this._recognition = null;
    }
  },

  // ── UI Helpers ────────────────────────────────────────────
  showVoiceIndicator() {
    document.getElementById('voiceIndicator').style.display = 'flex';
    document.getElementById('voiceStatus').textContent = '🎙️ Listening... Speak now';
    document.getElementById('voiceBtn').classList.add('recording');
    AppState.voiceActive = true;
  },

  hideVoiceIndicator() {
    document.getElementById('voiceIndicator').style.display = 'none';
    document.getElementById('voiceBtn').classList.remove('recording');
    AppState.voiceActive = false;
  },

  // ── Blob → Base64 ─────────────────────────────────────────
  blobToBase64(blob) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result.split(',')[1]);
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
  },
};

// ── Global Voice Functions (called from HTML) ──────────────
function startVoiceInput() {
  const voiceEnabled = document.getElementById('voiceInputEnabled');
  if (voiceEnabled && !voiceEnabled.checked) {
    showToast('🎙️ Voice input is disabled in settings', 2000);
    return;
  }
  BhashiniVoice.setLanguage(AppState.currentLanguage);
  BhashiniVoice.startRecording();
}

function stopVoiceInput() {
  BhashiniVoice.stopRecording();
  BhashiniVoice.stopWebSpeech();
  BhashiniVoice.hideVoiceIndicator();
}
