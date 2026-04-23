from fastapi import FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from contextlib import asynccontextmanager
import torch
import asyncio
from typing import AsyncIterator
from .core.config import get_settings
from .core.logger import get_logger
from .core.auth import create_auth_middleware
from .models.schemas import SynthesisRequest, EmotionTag
from .services.tts_engine import TTSEngine, gpu_guard

logger = get_logger(__name__)
settings = get_settings()

tts_engine: TTSEngine | None = None


@asynccontextmanager
async def lifespan(app: FastAPI):
    global tts_engine
    logger.info("Starting TTS service", cuda_available=torch.cuda.is_available())

    if torch.cuda.is_available():
        logger.info(
            "GPU detected",
            device=torch.cuda.get_device_name(0),
            memory_allocated=torch.cuda.memory_allocated() / 1024**2,
            memory_reserved=torch.cuda.memory_reserved() / 1024**2,
        )

    tts_engine = TTSEngine(
        model_path=settings.TTS_MODEL_PATH,
        device=settings.CUDA_DEVICE if torch.cuda.is_available() else "cpu",
        use_float16=settings.USE_FLOAT16,
    )

    try:
        tts_engine.load_model()
    except Exception as e:
        logger.error("Failed to load TTS model", error=str(e))

    yield

    if tts_engine is not None:
        tts_engine.unload()

    if torch.cuda.is_available():
        torch.cuda.empty_cache()
        logger.info("GPU cache cleared on shutdown")


app = FastAPI(
    title="NovelVoice TTS Service",
    description="AI-powered TTS service for novel voice synthesis",
    version="0.1.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.middleware("http")(create_auth_middleware(settings.BEARER_TOKEN))


@app.get("/health")
async def health_check():
    memory_info = gpu_guard.check_memory()
    return {
        "status": "healthy",
        "model_loaded": tts_engine.is_loaded if tts_engine else False,
        "cuda_available": torch.cuda.is_available(),
        "gpu_memory_allocated_mb": memory_info["allocated_mb"],
        "gpu_memory_free_mb": memory_info["free_mb"],
    }


@app.get("/v1/voices")
async def list_voices():
    return {
        "voices": [
            {"id": "default", "name": "Default Voice", "language": "zh-CN"},
            {"id": "female_young", "name": "Young Female", "language": "zh-CN"},
            {"id": "female_mature", "name": "Mature Female", "language": "zh-CN"},
            {"id": "male_young", "name": "Young Male", "language": "zh-CN"},
            {"id": "male_mature", "name": "Mature Male", "language": "zh-CN"},
        ]
    }


@app.post("/v1/synthesize")
async def synthesize(request: SynthesisRequest):
    if tts_engine is None or not tts_engine.is_loaded:
        raise HTTPException(status_code=503, detail="TTS model not loaded")

    try:
        audio_bytes = tts_engine.synthesize(
            text=request.text,
            speed=request.speed,
        )
        return StreamingResponse(
            iter([audio_bytes]),
            media_type="audio/pcm",
            headers={
                "Content-Length": str(len(audio_bytes)),
                "X-Audio-Duration-Ms": "0",
            },
        )
    except Exception as e:
        logger.error("Synthesis failed", error=str(e))
        raise HTTPException(status_code=500, detail="Synthesis failed")


@app.post("/v1/synthesize/stream")
async def synthesize_stream(request: SynthesisRequest):
    if tts_engine is None or not tts_engine.is_loaded:
        raise HTTPException(status_code=503, detail="TTS model not loaded")

    async def audio_stream() -> AsyncIterator[bytes]:
        try:
            chunk_size = 4096
            total_sent = 0

            async for chunk in tts_engine.synthesize_streaming(
                text=request.text,
                speed=request.speed,
            ):
                yield chunk
                total_sent += len(chunk)

            logger.info(
                "Streaming synthesis completed",
                text_length=len(request.text),
                bytes_sent=total_sent,
            )
        except Exception as e:
            logger.error("Streaming synthesis failed", error=str(e))
            yield b""

    return StreamingResponse(
        audio_stream(),
        media_type="audio/pcm",
        headers={
            "Transfer-Encoding": "chunked",
            "X-Audio-Format": "pcm",
            "X-Audio-Sample-Rate": "24000",
            "X-Audio-Bits": "16",
        },
    )


@app.get("/v1/model/status")
async def model_status():
    if tts_engine is None:
        return {"loaded": False, "memory": gpu_guard.check_memory()}

    memory_info = gpu_guard.check_memory()
    return {
        "loaded": tts_engine.is_loaded,
        "device": str(tts_engine.device),
        "use_float16": tts_engine.use_float16,
        "memory": memory_info,
    }


@app.post("/v1/model/unload")
async def unload_model():
    if tts_engine is not None:
        tts_engine.unload()
    return {"status": "unloaded"}
