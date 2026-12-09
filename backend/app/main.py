
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import text

from app.config import settings
from app.database import engine
from app.routes.transcriptions import router as transcription_router
from app.routes.stats import router as stats_router
from app.routes.text_to_speech import router as tts_router
from app.websocket.transcription_ws import router as websocket_router
from app.services.speech_service import speech_service


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Gemini client is initialized when a transcription session starts.
    yield


app = FastAPI(
    title="VoxScript API",
    version="1.0.0",
    lifespan=lifespan,
)

origins = [
    origin.strip()
    for origin in settings.cors_origins.split(",")
    if origin.strip()
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(transcription_router)
app.include_router(stats_router)
app.include_router(websocket_router)
app.include_router(tts_router)


@app.get("/health")
def health():
    try:
        with engine.connect() as connection:
            connection.execute(text("SELECT 1"))
        database_status = "healthy"
    except Exception:
        database_status = "unhealthy"

    model_status = speech_service.status()

    return {
        "status": (
            "healthy"
            if database_status == "healthy"
            else "degraded"
        ),
        "database": database_status,
        "speech_model": model_status,
    }
