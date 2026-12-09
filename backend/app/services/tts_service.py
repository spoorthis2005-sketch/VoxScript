
import base64

from google import genai

from app.config import settings


class TTSService:
    def __init__(self):
        self.client = None

        self.available_voices = {
            "Kore",
            "Puck",
            "Charon",
            "Fenrir",
            "Aoede",
            "Leda",
            "Orus",
            "Zephyr",
        }

    def get_client(self):
        if not settings.gemini_api_key:
            raise RuntimeError(
                "GEMINI_API_KEY is missing from backend/.env"
            )

        if self.client is None:
            self.client = genai.Client(
                api_key=settings.gemini_api_key,
                http_options={
                    "api_version": "v1beta"
                },
            )

        return self.client

    def generate_audio(
        self,
        text: str,
        voice: str = "Kore",
        style: str = "Speak naturally and clearly",
    ) -> bytes:

        if not text or not text.strip():
            raise ValueError("Text cannot be empty")

        if voice not in self.available_voices:
            raise ValueError("Invalid voice selected")

        client = self.get_client()

        interaction = client.interactions.create(
            model=settings.gemini_tts_model,
            input=[
                {
                    "type": "user_input",
                    "content": [
                        {
                            "type": "text",
                            "text": text.strip(),
                            "annotations": [
                                {
                                    "type": "speech_metadata",
                                    "style": style,
                                }
                            ],
                        }
                    ],
                }
            ],
            response_format={
                "type": "audio"
            },
            generation_config={
                "speech_config": [
                    {
                        "voice": voice
                    }
                ]
            },
        )

        audio_data = interaction.output_audio

        if not audio_data or not audio_data.data:
            raise RuntimeError(
                "Gemini did not return any audio"
            )

        return base64.b64decode(audio_data.data)


tts_service = TTSService()
