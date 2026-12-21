"""
IP SHAKTI SAHAYAK — FastAPI Backend
Multilingual RAG-based Patent Intelligence Chatbot
"""
import os
import base64
import logging
from pathlib import Path
from typing import Optional

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel
from dotenv import load_dotenv

from rag.retriever import RAGRetriever
from bhashini.asr import BhashiniASR
from bhashini.nmt import BhashiniNMT
from bhashini.tts import BhashiniTTS
from llm.chain import PatentRAGChain

# ── Setup ──────────────────────────────────────────────────
load_dotenv()
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("ip_shakti")

# ── App ─────────────────────────────────────────────────────
app = FastAPI(
    title="IP SHAKTI SAHAYAK",
    description="AI-Powered Multilingual Patent Intelligence Assistant",
    version="1.0.0",
)

# CORS — allow frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Restrict in production
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ── Serve Frontend ──────────────────────────────────────────
frontend_path = Path(__file__).parent.parent / "frontend"
if frontend_path.exists():
    app.mount("/static", StaticFiles(directory=str(frontend_path), html=True), name="static")

# ── Initialize Services ─────────────────────────────────────
rag_retriever = None
rag_chain     = None
bhashini_asr  = None
bhashini_nmt  = None
bhashini_tts  = None


@app.on_event("startup")
async def startup():
    global rag_retriever, rag_chain, bhashini_asr, bhashini_nmt, bhashini_tts

    logger.info("🚀 Starting IP SHAKTI SAHAYAK...")

    # Initialize RAG components
    db_path = Path(__file__).parent / "data" / "chroma_db"
    rag_retriever = RAGRetriever(db_path=str(db_path))
    rag_chain     = PatentRAGChain(retriever=rag_retriever)

    # Initialize Bhashini services (only mark NMT active if real credentials exist)
    bhashini_api_key = os.getenv("BHASHINI_API_KEY", "").strip()
    bhashini_user_id = os.getenv("BHASHINI_USER_ID", "").strip()
    if bhashini_api_key in ("", "your_bhashini_api_key_here"):
        bhashini_api_key = ""
    if bhashini_user_id in ("", "your_bhashini_user_id_here"):
        bhashini_user_id = ""

    bhashini_asr = BhashiniASR(api_key=bhashini_api_key, user_id=bhashini_user_id)
    bhashini_nmt = BhashiniNMT(api_key=bhashini_api_key, user_id=bhashini_user_id) if bhashini_api_key else None
    bhashini_tts = BhashiniTTS(api_key=bhashini_api_key, user_id=bhashini_user_id)

    logger.info("✅ All services initialized.")


# ── Pydantic Models ─────────────────────────────────────────
class ChatRequest(BaseModel):
    query: Optional[str] = None
    question: Optional[str] = None
    message: Optional[str] = None
    language: str = "en"           # 'en' | 'hi' | 'kn'
    history: list[dict] = []
    jurisdiction: Optional[str] = "india"
    session_id: Optional[str] = None


class ChatResponse(BaseModel):
    answer: str
    sources: list[str] = []
    citations: list[dict] = []
    patent_records: list[dict] = []
    official_portals: dict = {}
    language: str
    audio_base64: Optional[str] = None
    confidence_level: Optional[str] = "High"
    disclaimer: Optional[str] = "Informational guidance only. Not a substitute for legal advice from a registered Patent Agent."


class ASRRequest(BaseModel):
    audio_base64: str
    language: str = "en"
    format: str = "webm"


class TTSRequest(BaseModel):
    text: str
    language: str = "en"
    speed: float = 1.0


class TTSResponse(BaseModel):
    audio_base64: str


# ── Health Check ─────────────────────────────────────────────
@app.get("/health")
@app.get("/api/health")
async def health():
    return {
        "status": "ok",
        "service": "IP SHAKTI SAHAYAK",
        "version": "1.0.0",
        "rag_ready": rag_retriever is not None,
    }


# ── Chat Endpoint ─────────────────────────────────────────────
@app.post("/chat", response_model=ChatResponse)
@app.post("/api/chat", response_model=ChatResponse)
async def chat(req: ChatRequest):
    """
    Main RAG chat endpoint.
    1. Translates non-English queries to English (via Bhashini NMT)
    2. Retrieves relevant patent documents from ChromaDB
    3. Generates answer via Gemini LLM
    4. Translates answer back to requested language
    5. Optionally generates audio (Bhashini TTS)
    """
    if not rag_chain:
        raise HTTPException(503, "RAG chain not initialized")

    user_query = (req.query or req.question or req.message or "").strip()
    lang       = req.language or "en"
    history    = req.history or []

    if not user_query:
        raise HTTPException(400, "Query/question cannot be empty")

    logger.info(f"Chat request: lang={lang}, query={user_query[:80]}")

    # Step 1: Translate to English if needed
    english_query = user_query
    if lang != "en" and bhashini_nmt:
        try:
            english_query = await bhashini_nmt.translate(user_query, src=lang, tgt="en")
        except Exception as e:
            logger.warning(f"NMT translation failed: {e} — using original query")

    # Step 2: RAG retrieval + Live Patent Research + LLM generation
    # Gemini generates directly in the requested language (en/hi/kn) preserving original patent numbers/titles
    jurisdiction = req.jurisdiction or "india"
    result = await rag_chain.run(
        query=english_query if english_query != user_query else user_query,
        language=lang,
        history=history,
        jurisdiction=jurisdiction,
    )
    final_answer     = result["answer"]
    sources          = result.get("sources", [])
    citation_list    = result.get("citations") or [{"title": s, "url": ""} for s in sources]
    patent_records   = result.get("patent_records", [])
    official_portals = result.get("official_portals", {})
    is_patent_query  = result.get("is_patent_query", False)

    # Compute honest confidence level
    if is_patent_query and not patent_records:
        confidence = "Medium (Verify Official Portal)"
    elif patent_records or sources:
        confidence = "High"
    else:
        confidence = "Medium"

    # Step 3: TTS (optional, generate audio for response)
    audio_b64 = None
    auto_tts_enabled = os.getenv("AUTO_TTS", "false").lower() == "true"
    if auto_tts_enabled and bhashini_tts and bhashini_tts.api_key:
        try:
            plain_text = _strip_markdown(final_answer)[:400]
            audio_bytes = await bhashini_tts.synthesize(plain_text, language=lang)
            if audio_bytes:
                audio_b64 = base64.b64encode(audio_bytes).decode()
        except Exception as e:
            logger.warning(f"TTS failed: {e}")

    return ChatResponse(
        answer=final_answer,
        sources=sources,
        citations=citation_list,
        patent_records=patent_records,
        official_portals=official_portals,
        language=lang,
        audio_base64=audio_b64,
        confidence_level=confidence,
        disclaimer="Informational guidance only. Not a substitute for legal advice from a registered Patent Agent.",
    )


# ── ASR Endpoint ──────────────────────────────────────────────
@app.post("/asr")
@app.post("/api/asr")
async def speech_to_text(req: ASRRequest):
    """
    Bhashini ASR: convert voice audio to text.
    """
    if not bhashini_asr:
        raise HTTPException(503, "ASR service not initialized")

    try:
        audio_bytes = base64.b64decode(req.audio_base64)
        transcript  = await bhashini_asr.transcribe(
            audio_bytes=audio_bytes,
            language=req.language,
            format=req.format,
        )
        return {"transcript": transcript, "language": req.language, "configured": True}
    except Exception as e:
        logger.error(f"ASR error: {e}")
        raise HTTPException(500, f"ASR processing failed: {str(e)}")


# ── TTS Endpoint ──────────────────────────────────────────────
@app.post("/tts", response_model=TTSResponse)
@app.post("/api/tts", response_model=TTSResponse)
async def text_to_speech(req: TTSRequest):
    """
    Bhashini TTS: convert text to speech audio.
    """
    if not bhashini_tts:
        raise HTTPException(503, "TTS service not initialized")

    try:
        text = _strip_markdown(req.text)[:500]
        audio_bytes = await bhashini_tts.synthesize(
            text=text,
            language=req.language,
            speed=req.speed,
        )
        if not audio_bytes:
            raise HTTPException(500, "TTS returned empty audio")

        return TTSResponse(audio_base64=base64.b64encode(audio_bytes).decode())
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"TTS error: {e}")
        raise HTTPException(500, f"TTS processing failed: {str(e)}")


# ── Patent Search Endpoint ────────────────────────────────────
@app.post("/patent_search")
@app.post("/api/patent_search")
async def patent_search(req: ChatRequest):
    """
    Dedicated patent prior art & live research endpoint.
    Retrieves verified patent records, claims, citations, and official portal links.
    """
    if not rag_chain:
        raise HTTPException(503, "RAG chain not initialized")

    query = (req.query or req.question or "").strip()
    if not query:
        raise HTTPException(400, "Search query cannot be empty")

    search_result = rag_chain.searcher.search(
        query=query,
        jurisdiction=req.jurisdiction or "All"
    )

    return {
        "query": query,
        "total_found": search_result.total_found,
        "records": [r.dict() for r in search_result.records],
        "official_portals": search_result.official_portals,
        "disclaimer": search_result.disclaimer,
    }


# ── Utility ───────────────────────────────────────────────────
def _strip_markdown(text: str) -> str:
    """Remove markdown formatting for TTS."""
    import re
    text = re.sub(r'#{1,6}\s+', '', text)
    text = re.sub(r'\*{1,3}([^*]+)\*{1,3}', r'\1', text)
    text = re.sub(r'```[\s\S]*?```', '', text)
    text = re.sub(r'`([^`]+)`', r'\1', text)
    text = re.sub(r'\[([^\]]+)\]\([^)]+\)', r'\1', text)
    text = re.sub(r'^[-•]\s+', '', text, flags=re.MULTILINE)
    text = re.sub(r'^\d+\.\s+', '', text, flags=re.MULTILINE)
    text = re.sub(r'^>\s+', '', text, flags=re.MULTILINE)
    text = re.sub(r'\n{2,}', '. ', text)
    text = re.sub(r'\n', ' ', text)
    return text.strip()


# ── Serve Built Frontend (Single-URL Production Mode) ──────────
dist_path = (Path(__file__).parent.parent / "frontend" / "dist").resolve()
if dist_path.exists():
    assets_dir = dist_path / "assets"
    if assets_dir.exists():
        app.mount("/assets", StaticFiles(directory=str(assets_dir)), name="assets")

    @app.get("/{full_path:path}", include_in_schema=False)
    async def serve_spa(full_path: str):
        if full_path.startswith("api/"):
            raise HTTPException(404, "API endpoint not found")
        candidate = (dist_path / full_path).resolve()
        if full_path and candidate.is_relative_to(dist_path) and candidate.is_file():
            return FileResponse(str(candidate))
        return FileResponse(str(dist_path / "index.html"))


# ── Run ───────────────────────────────────────────────────────
if __name__ == "__main__":
    import uvicorn
    uvicorn.run(
        "main:app",
        host="0.0.0.0",
        port=8000,
        reload=True,
        log_level="info",
    )
