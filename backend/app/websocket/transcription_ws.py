
import asyncio
import json
import logging
import re

from fastapi import APIRouter, WebSocket, WebSocketDisconnect
from google.genai import types

from app.config import settings
from app.services.speech_service import speech_service

router = APIRouter()
logger = logging.getLogger(__name__)


def detect_language(text):
    """Detect languages based on the scripts used in the transcript."""

    if not text:
        return "Unknown"

    languages = []

    if re.search(r"[\u0C80-\u0CFF]", text):
        languages.append("Kannada")

    if re.search(r"[\u0900-\u097F]", text):
        languages.append("Hindi")

    if re.search(r"[A-Za-z]", text):
        languages.append("English")

    return " + ".join(languages) if languages else "Unknown"


@router.websocket("/ws/transcribe")
async def transcribe_socket(websocket: WebSocket):
    await websocket.accept()

    transcript_parts = []
    send_lock = asyncio.Lock()
    stop_requested = asyncio.Event()
    final_event = asyncio.Event()

    async def send_message(data):
        async with send_lock:
            await websocket.send_json(data)

    def complete_text():
        return " ".join(
            part for part in transcript_parts if part
        ).strip()

    try:
        client = speech_service.get_client()

        async with client.aio.live.connect(
            model=settings.gemini_model,
            config=speech_service.live_config(),
        ) as session:

            async def receive_transcripts():
                try:
                    async for response in session.receive():
                        content = response.server_content

                        if not content:
                            continue

                        interim = content.interim_input_transcription
                        final = content.input_transcription

                        if interim and interim.text:
                            current = " ".join(
                                transcript_parts + [interim.text.strip()]
                            ).strip()

                            await send_message({
                                "type": "partial",
                                "text": current,
                                "detected_language": detect_language(current),
                            })

                        if final and final.text:
                            segment = final.text.strip()

                            if segment:
                                transcript_parts.append(segment)

                                current = complete_text()

                                await send_message({
                                    "type": "partial",
                                    "text": current,
                                    "detected_language": detect_language(current),
                                })

                                if stop_requested.is_set():
                                    final_event.set()

                except asyncio.CancelledError:
                    raise

                except Exception as exc:
                    logger.exception("Gemini receive error")

                    if not stop_requested.is_set():
                        await send_message({
                            "type": "error",
                            "message": f"Gemini receive error: {exc}",
                        })

            receiver_task = asyncio.create_task(
                receive_transcripts()
            )

            try:
                await send_message({
                    "type": "status",
                    "status": "connected",
                    "model_ready": True,
                })

                while True:
                    message = await websocket.receive()

                    if message["type"] == "websocket.disconnect":
                        break

                    if "text" in message:
                        try:
                            control = json.loads(message["text"])
                        except json.JSONDecodeError:
                            continue

                        if control.get("action") == "stop":
                            stop_requested.set()

                            await session.send_realtime_input(
                                audio_stream_end=True
                            )

                            try:
                                await asyncio.wait_for(
                                    final_event.wait(),
                                    timeout=6,
                                )
                            except asyncio.TimeoutError:
                                logger.warning(
                                    "Timed out waiting for final "
                                    "transcription event"
                                )

                            final_text = complete_text()

                            await send_message({
                                "type": "final",
                                "text": final_text,
                                "detected_language": detect_language(final_text),
                            })

                            break

                        continue

                    raw = message.get("bytes")

                    if not raw:
                        continue

                    if len(raw) > settings.max_chunk_bytes:
                        await send_message({
                            "type": "error",
                            "message": "Audio chunk exceeds size limit",
                        })
                        continue

                    await session.send_realtime_input(
                        audio=types.Blob(
                            data=raw,
                            mime_type="audio/pcm;rate=16000",
                        )
                    )

            finally:
                receiver_task.cancel()
                await asyncio.gather(
                    receiver_task,
                    return_exceptions=True,
                )

    except WebSocketDisconnect:
        pass

    except Exception as exc:
        logger.exception("Transcription WebSocket failed")

        try:
            await send_message({
                "type": "error",
                "message": str(exc),
            })
        except Exception:
            pass
