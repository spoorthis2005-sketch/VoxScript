from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    database_url: str
    gemini_api_key: str
    gemini_model: str = "gemini-3.5-transcribe-live"
    gemini_tts_model: str = "gemini-3.8-flash-tts"
    cors_origins: str = "http://localhost:5173"

    # Keep these temporarily until the Whisper service is replaced.
    whisper_model: str = "small"
    whisper_device: str = "cpu"
    whisper_compute_type: str = "int8"

    audio_chunk_seconds: float = 5.0
    overlap_seconds: float = 1.0
    max_chunk_bytes: int = 2_000_000

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore"
    )


settings = Settings()