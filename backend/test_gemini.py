
import asyncio
from google import genai
from google.genai import types
from app.config import settings


async def main():
    client = genai.Client(
        api_key=settings.gemini_api_key,
        http_options={"api_version": "v1beta"},
    )

    print("Connecting to Gemini Live API using v1beta...")

    try:
        async with client.aio.live.connect(
            model=settings.gemini_model,
            config=types.LiveConnectConfig(
                response_modalities=["TEXT"],
                input_audio_transcription=types.AudioTranscriptionConfig(),
            ),
        ) as session:

            print("WebSocket connected. Waiting for setup...")

            async for response in session.receive():
                if response.setup_complete:
                    print("SUCCESS: Gemini Live session is ready!")
                    break

    except Exception as exc:
        print("CONNECTION FAILED:")
        print(type(exc).__name__, str(exc))


asyncio.run(main())
