
import logging

from fastapi import APIRouter, HTTPException
from fastapi.concurrency import run_in_threadpool
from pydantic import BaseModel, Field
from fastapi.responses import Response

from app.services.tts_service import tts_service

router = APIRouter(
    prefix="/api/tts",
    tags=["Text to Speech"],
)

logger = logging.getLogger(__name__)


class TTSRequest(BaseModel):
    text: str = Field(min_length=1, max_length=10000)
    voice: str = "Kore"
    style: str = "Speak naturally and clearly"


@router.post("/generate")
async def generate_speech(request: TTSRequest):

    if not request.text.strip():
        raise HTTPException(
            status_code=400,
            detail="Text cannot be empty",
        )

    try:
        audio_data = await run_in_threadpool(
            tts_service.generate_audio,
            request.text,
            request.voice,
            request.style,
        )

        return Response(
            content=audio_data,
            media_type="audio/wav",
            headers={
                "Content-Disposition": "attachment; filename=speech.wav"
            },
        )

    except ValueError as exc:
        raise HTTPException(
            status_code=400,
            detail=str(exc),
        )

    except Exception:
        logger.exception("Text-to-speech generation failed")

        raise HTTPException(
            status_code=502,
            detail="Speech generation failed. Please try again.",
        )
