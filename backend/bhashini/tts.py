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

LANG_CODES = {"en": "en", "hi": "hi", "kn": "kn"}

# Default voice genders per language
LANG_VOICES = {
    "en": "female",
    "hi": "female",
    "kn": "female",
}


class BhashiniTTS:
    def __init__(self, api_key: str = "", user_id: str = ""):
        self.api_key = api_key
        self.user_id = user_id
        self._pipeline_configs = {}

        if not api_key:
            logger.warning("⚠️ Bhashini API key not set — TTS disabled")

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
        Synthesize text to speech audio bytes (WAV).
        Returns None on failure.
        """
        if not self.api_key:
            return None

        if not text or not text.strip():
            return None

        lang_code  = LANG_CODES.get(language, language)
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

        return None
