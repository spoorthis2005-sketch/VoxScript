
from google import genai
from google.genai import types

from app.config import settings


class SpeechService:
    def __init__(self):
        self.client = None
        self.error = None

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

    def live_config(self):
        return types.LiveConnectConfig(
            response_modalities=["TEXT"],

            input_audio_transcription=types.AudioTranscriptionConfig(
                language_codes=[
                    "kn-IN",
                    "hi-IN",
                    "en-US",
                ],
            ),

            system_instruction=(
                "You are a multilingual speech transcription system. "
                "Transcribe the speaker's exact words without translating. "
                "Use Kannada script for Kannada speech. "
                "Use Devanagari script for Hindi speech. "
                "Use Latin script for English speech. "
                "For mixed Kannada-English speech, keep Kannada words "
                "in Kannada script and English words in Latin script. "
                "For mixed Hindi-English speech, keep Hindi words "
                "in Devanagari and English words in Latin script. "
                "Do not transliterate English words into Indian scripts. "
                "Do not summarize, paraphrase, or omit spoken words."
            ),
        )

    def status(self):
        return {
            "ready": bool(settings.gemini_api_key),
            "error": self.error,
            "model": settings.gemini_model,
        }


speech_service = SpeechService()
