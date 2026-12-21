"""
IP SHAKTI SAHAYAK — Bhashini ASR (Automatic Speech Recognition)
Converts voice audio to text using Bhashini ULCA API
Docs: https://bhashini.gov.in/ulca/services
"""
import io
import wave
import logging
import base64
import asyncio
import httpx
from typing import Optional

logger = logging.getLogger(__name__)

BHASHINI_INFERENCE_URL = "https://dhruva-api.bhashini.gov.in/services/inference/pipeline"
BHASHINI_CONFIG_URL    = "https://meity-auth.ulcacontrib.org/ulca/apis/v0/model/getModelsPipeline"


# Language to Bhashini source language code
LANG_CODES = {
    "en": "en",
    "hi": "hi",
    "kn": "kn",
}

# Audio format to mime type
FORMAT_MIME = {
    "webm": "audio/webm",
    "wav":  "audio/wav",
    "mp3":  "audio/mp3",
    "ogg":  "audio/ogg",
    "flac": "audio/flac",
}


class BhashiniASR:
    def __init__(self, api_key: str = "", user_id: str = ""):
        self.api_key  = api_key
        self.user_id  = user_id
        self._pipeline_configs = {}  # cache per language

        if not api_key:
            logger.info("ℹ️ Bhashini API key not set — ASR will use PyAV + SpeechRecognition fallback")

    async def _get_pipeline_config(self, language: str) -> Optional[dict]:
        """Get Bhashini pipeline config for a language (cached)."""
        if language in self._pipeline_configs:
            return self._pipeline_configs[language]

        try:
            async with httpx.AsyncClient(timeout=10) as client:
                resp = await client.post(
                    BHASHINI_CONFIG_URL,
                    json={
                        "pipelineTasks": [{"taskType": "asr", "config": {"language": {"sourceLanguage": LANG_CODES.get(language, language)}}}],
                        "pipelineRequestConfig": {"pipelineId": "64392f96daac500b55c543cd"},
                    },
                    headers={
                        "userID": self.user_id,
                        "ulcaApiKey": self.api_key,
                        "Content-Type": "application/json",
                    },
                )
                resp.raise_for_status()
                data = resp.json()
                config = data.get("pipelineResponseConfig", [{}])[0]
                self._pipeline_configs[language] = config
                return config
        except Exception as e:
            logger.error(f"Bhashini pipeline config error: {e}")
            return None

    async def transcribe(
        self,
        audio_bytes: bytes,
        language: str = "en",
        format: str = "webm",
    ) -> str:
        """
        Transcribe audio bytes to text using Bhashini ASR when configured,
        with automatic PyAV + SpeechRecognition fallback for browsers without Web Speech API.
        """
        if self.api_key:
            lang_code = LANG_CODES.get(language, language)
            audio_b64 = base64.b64encode(audio_bytes).decode("utf-8")

            # Get service ID
            config = await self._get_pipeline_config(language)
            service_id = ""
            if config:
                try:
                    service_id = config.get("config", [{}])[0].get("serviceId", "")
                except (IndexError, KeyError):
                    pass

            payload = {
                "pipelineTasks": [
                    {
                        "taskType": "asr",
                        "config": {
                            "language": {"sourceLanguage": lang_code},
                            "serviceId": service_id,
                            "audioFormat": format,
                            "samplingRate": 16000,
                            "encoding": "base64",
                            "bitsPerSample": "undetermined",
                            "channel": "mono",
                            "postProcessors": None,
                        },
                    }
                ],
                "inputData": {
                    "audio": [{"audioContent": audio_b64}],
                },
            }

            try:
                async with httpx.AsyncClient(timeout=30) as client:
                    resp = await client.post(
                        BHASHINI_INFERENCE_URL,
                        json=payload,
                        headers={
                            "Authorization": self.api_key,
                            "Content-Type": "application/json",
                        },
                    )
                    resp.raise_for_status()
                    data = resp.json()

                    # Extract transcript
                    outputs = data.get("pipelineResponse", [{}])[0].get("output", [])
                    if outputs:
                        transcript = outputs[0].get("source", "")
                        if transcript and transcript.strip():
                            logger.info(f"Bhashini ASR transcript ({language}): {transcript[:80]}")
                            return transcript.strip()

            except httpx.HTTPStatusError as e:
                logger.error(f"Bhashini ASR HTTP error {e.response.status_code}: {e.response.text[:200]}")
            except Exception as e:
                logger.error(f"Bhashini ASR error: {e}")

        # Fallback: decode webm/ogg/wav via PyAV -> PCM WAV and run SpeechRecognition
        return await asyncio.to_thread(self._fallback_asr, audio_bytes, language)

    def _fallback_asr(self, audio_bytes: bytes, language: str) -> str:
        """Decode browser MediaRecorder audio using PyAV and transcribe via SpeechRecognition."""
        if not audio_bytes:
            return ""
        try:
            import av
            import speech_recognition as sr
        except ImportError:
            logger.warning("PyAV or SpeechRecognition not installed — ASR fallback unavailable")
            return ""

        lang_map = {"en": "en-IN", "hi": "hi-IN", "kn": "kn-IN"}
        locale = lang_map.get(language, "en-IN")

        try:
            # Decode compressed audio (webm/ogg/mp3/wav) into 16kHz mono s16le WAV
            in_buf = io.BytesIO(audio_bytes)
            pcm_chunks = []
            with av.open(in_buf) as container:
                audio_stream = next((s for s in container.streams if s.type == "audio"), None)
                if audio_stream is None:
                    return ""
                resampler = av.AudioResampler(format="s16", layout="mono", rate=16000)
                for frame in container.decode(audio_stream):
                    for resampled in resampler.resample(frame):
                        pcm_chunks.append(bytes(resampled.planes[0]))

            if not pcm_chunks:
                return ""

            wav_buf = io.BytesIO()
            with wave.open(wav_buf, "wb") as wf:
                wf.setnchannels(1)
                wf.setsampwidth(2)
                wf.setframerate(16000)
                wf.writeframes(b"".join(pcm_chunks))
            wav_buf.seek(0)

            recognizer = sr.Recognizer()
            with sr.AudioFile(wav_buf) as source:
                audio_data = recognizer.record(source)

            transcript = recognizer.recognize_google(audio_data, language=locale)
            logger.info(f"Fallback ASR transcript ({locale}): {transcript[:80]}")
            return transcript.strip()
        except Exception as e:
            logger.warning(f"Fallback ASR could not transcribe audio: {e}")
            return ""
