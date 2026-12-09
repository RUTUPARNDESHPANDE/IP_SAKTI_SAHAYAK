"""
IP SHAKTI SAHAYAK — Bhashini NMT (Neural Machine Translation)
Translates between English, Hindi, and Kannada using Bhashini API
"""
import logging
import httpx

logger = logging.getLogger(__name__)

BHASHINI_INFERENCE_URL = "https://dhruva-api.bhashini.gov.in/services/inference/pipeline"
BHASHINI_CONFIG_URL    = "https://meity-auth.ulcacontrib.org/ulca/apis/v0/model/getModelsPipeline"

LANG_CODES = {"en": "en", "hi": "hi", "kn": "kn"}


class BhashiniNMT:
    def __init__(self, api_key: str = "", user_id: str = ""):
        self.api_key = api_key
        self.user_id = user_id
        self._pipeline_configs = {}

        if not api_key:
            logger.warning("⚠️ Bhashini API key not set — NMT translation disabled")

    async def _get_pipeline_config(self, src: str, tgt: str) -> dict:
        """Get NMT pipeline config (cached by language pair)."""
        key = f"{src}-{tgt}"
        if key in self._pipeline_configs:
            return self._pipeline_configs[key]

        try:
            async with httpx.AsyncClient(timeout=10) as client:
                resp = await client.post(
                    BHASHINI_CONFIG_URL,
                    json={
                        "pipelineTasks": [{
                            "taskType": "translation",
                            "config": {
                                "language": {
                                    "sourceLanguage": LANG_CODES.get(src, src),
                                    "targetLanguage": LANG_CODES.get(tgt, tgt),
                                }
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
                self._pipeline_configs[key] = config
                return config
        except Exception as e:
            logger.error(f"Bhashini NMT config error: {e}")
            return {}

    async def translate(self, text: str, src: str = "en", tgt: str = "hi") -> str:
        """
        Translate text between languages.
        Falls back to original text if translation fails.
        """
        if not self.api_key or src == tgt:
            return text

        if not text or not text.strip():
            return text

        # Bhashini has a ~5000 char limit per call — split if needed
        if len(text) > 4000:
            parts = self._split_text(text, max_len=3500)
            translated_parts = []
            for part in parts:
                translated = await self._translate_chunk(part, src, tgt)
                translated_parts.append(translated)
            return "\n".join(translated_parts)

        return await self._translate_chunk(text, src, tgt)

    async def _translate_chunk(self, text: str, src: str, tgt: str) -> str:
        """Translate a single chunk of text."""
        config = await self._get_pipeline_config(src, tgt)
        service_id = ""
        try:
            service_id = config.get("config", [{}])[0].get("serviceId", "")
        except (IndexError, KeyError):
            pass

        payload = {
            "pipelineTasks": [{
                "taskType": "translation",
                "config": {
                    "language": {
                        "sourceLanguage": LANG_CODES.get(src, src),
                        "targetLanguage": LANG_CODES.get(tgt, tgt),
                    },
                    "serviceId": service_id,
                },
            }],
            "inputData": {
                "input": [{"source": text}],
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

                outputs = data.get("pipelineResponse", [{}])[0].get("output", [])
                if outputs:
                    translated = outputs[0].get("target", "")
                    if translated:
                        logger.info(f"NMT {src}→{tgt}: {text[:40]!r} → {translated[:40]!r}")
                        return translated

        except httpx.HTTPStatusError as e:
            logger.error(f"Bhashini NMT HTTP {e.response.status_code}: {e.response.text[:150]}")
        except Exception as e:
            logger.error(f"Bhashini NMT error: {e}")

        # Fallback: return original
        return text

    @staticmethod
    def _split_text(text: str, max_len: int = 3500) -> list[str]:
        """Split long text at paragraph boundaries."""
        paragraphs = text.split("\n\n")
        chunks, current = [], ""
        for para in paragraphs:
            if len(current) + len(para) < max_len:
                current += para + "\n\n"
            else:
                if current:
                    chunks.append(current.strip())
                current = para + "\n\n"
        if current:
            chunks.append(current.strip())
        return chunks or [text]
