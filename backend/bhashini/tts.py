"""
IP SHAKTI SAHAYAK — Bhashini TTS (Text-to-Speech)
Converts text to speech audio using Bhashini API
"""
import logging
import base64
import httpx
from typing import Optional

logger = logging.getLogger(__name__)

BHASHINI_INFERENCE_URL = "https://dhruva-api.bhashini.gov.in/services/inference/pipeline"
BHASHINI_CONFIG_URL    = "https://meity-auth.ulcacontrib.org/ulca/apis/v0/model/getModelsPipeline"

LANG_CODES = {"en": "en", "hi": "hi", "kn": "kn", "mr": "mr", "ta": "ta", "te": "te"}

# Default voice genders per language
LANG_VOICES = {
    "en": "female",
    "hi": "female",
    "kn": "female",
    "mr": "female",
    "ta": "female",
    "te": "female",
}


class BhashiniTTS:
    def __init__(self, api_key: str = "", user_id: str = ""):
        self.api_key = api_key
        self.user_id = user_id
        self._pipeline_configs = {}

        if not api_key:
            logger.info("ℹ️ Bhashini API key not set — TTS will use multilingual HTTP synthesis fallback")

    @staticmethod
    def _split_chunks(text: str, max_len: int = 180) -> list[str]:
        """Split text into sentence/word chunks suitable for TTS requests."""
        cleaned = " ".join((text or "").split()).strip()
        if not cleaned:
            return []
        words = cleaned[:600].split(" ")
        chunks = []
        current = ""
        for word in words:
            if len(current) + len(word) + 1 <= max_len:
                current = f"{current} {word}".strip()
            else:
                if current:
                    chunks.append(current)
                current = word[:max_len]
        if current:
            chunks.append(current)
        return chunks

    async def _fallback_tts(self, text: str, language: str = "en") -> Optional[bytes]:
        """Fallback multilingual TTS returning MP3 bytes for English, Kannada, Hindi, etc."""
        lang_code = LANG_CODES.get(language, "en")
        chunks = self._split_chunks(text)
        if not chunks:
            return None
        audio_parts = []
        try:
            async with httpx.AsyncClient(
                timeout=12,
                follow_redirects=True,
                headers={"User-Agent": "Mozilla/5.0"},
            ) as client:
                for chunk in chunks:
                    resp = await client.get(
                        "https://translate.google.com/translate_tts",
                        params={"ie": "UTF-8", "client": "tw-ob", "tl": lang_code, "q": chunk},
                    )
                    if resp.status_code == 200 and resp.content:
                        audio_parts.append(resp.content)
            if audio_parts:
                combined = b"".join(audio_parts)
                logger.info(f"Fallback TTS generated {len(combined)} bytes for language={lang_code}")
                return combined
        except Exception as e:
            logger.error(f"Fallback TTS error: {e}")
        return None

    async def _get_pipeline_config(self, language: str) -> dict:
        """Get TTS pipeline config for a language."""
        if language in self._pipeline_configs:
            return self._pipeline_configs[language]

        try:
            async with httpx.AsyncClient(timeout=10) as client:
                resp = await client.post(
                    BHASHINI_CONFIG_URL,
                    json={
                        "pipelineTasks": [{
                            "taskType": "tts",
                            "config": {
                                "language": {"sourceLanguage": LANG_CODES.get(language, language)},
                            },
                        }],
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
            logger.error(f"Bhashini TTS config error: {e}")
            return {}

    async def synthesize(
        self,
        text: str,
        language: str = "en",
        speed: float = 1.0,
        gender: Optional[str] = None,
    ) -> Optional[bytes]:
        """
        Synthesize text to speech audio bytes (WAV via Bhashini or MP3 via fallback).
        Returns None on failure.
        """
        if not text or not text.strip():
            return None

        lang_code = LANG_CODES.get(language, language)
        if not self.api_key:
            return await self._fallback_tts(text, lang_code)
        voice_gender = gender or LANG_VOICES.get(language, "female")

        # Get service ID
        config = await self._get_pipeline_config(language)
        service_id = ""
        try:
            service_id = config.get("config", [{}])[0].get("serviceId", "")
        except (IndexError, KeyError):
            pass

        payload = {
            "pipelineTasks": [{
                "taskType": "tts",
                "config": {
                    "language": {"sourceLanguage": lang_code},
                    "serviceId": service_id,
                    "gender": voice_gender,
                    "samplingRate": 8000,
                    "audioFormat": "wav",
                    "encoding": "base64",
                },
            }],
            "inputData": {
                "input": [{"source": text[:500]}],
                "audio": [],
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

                outputs = data.get("pipelineResponse", [{}])[0].get("audio", [])
                if outputs:
                    audio_b64 = outputs[0].get("audioContent", "")
                    if audio_b64:
                        audio_bytes = base64.b64decode(audio_b64)
                        logger.info(f"TTS generated {len(audio_bytes)} bytes for language={language}")
                        return audio_bytes

        except httpx.HTTPStatusError as e:
            logger.error(f"Bhashini TTS HTTP {e.response.status_code}: {e.response.text[:150]}")
        except Exception as e:
            logger.error(f"Bhashini TTS error: {e}")

        return await self._fallback_tts(text, lang_code)
