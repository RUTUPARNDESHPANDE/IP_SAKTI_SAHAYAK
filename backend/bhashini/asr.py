"""
IP SHAKTI SAHAYAK — Bhashini ASR (Automatic Speech Recognition)
Converts voice audio to text using Bhashini ULCA API
Docs: https://bhashini.gov.in/ulca/services
"""
import logging
import base64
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
            logger.warning("⚠️ Bhashini API key not set — ASR will return empty results")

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
        Transcribe audio bytes to text using Bhashini ASR.
        Returns empty string on failure.
        """
        if not self.api_key:
            logger.warning("Bhashini API key not configured")
            return ""

        lang_code = LANG_CODES.get(language, language)
        mime_type = FORMAT_MIME.get(format, "audio/webm")

        # Encode audio to base64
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
                    logger.info(f"ASR transcript ({language}): {transcript[:80]}")
                    return transcript.strip()

        except httpx.HTTPStatusError as e:
            logger.error(f"Bhashini ASR HTTP error {e.response.status_code}: {e.response.text[:200]}")
        except Exception as e:
            logger.error(f"Bhashini ASR error: {e}")

        return ""
