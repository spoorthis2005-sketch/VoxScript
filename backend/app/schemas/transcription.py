from datetime import datetime
from pydantic import BaseModel, ConfigDict, Field, field_validator


class TranscriptionBase(BaseModel):
    title: str = Field(min_length=1, max_length=200)
    transcript_text: str = Field(min_length=1)
    detected_language: str | None = Field(default=None, max_length=20)
    duration_seconds: float = Field(default=0, ge=0, le=86400)

    @field_validator("title", "transcript_text")
    @classmethod
    def non_empty(cls, value: str) -> str:
        value = value.strip()
        if not value:
            raise ValueError("must not be empty")
        return value


class TranscriptionCreate(TranscriptionBase):
    pass


class TranscriptionUpdate(BaseModel):
    title: str | None = Field(default=None, min_length=1, max_length=200)
    transcript_text: str | None = Field(default=None, min_length=1)
    detected_language: str | None = Field(default=None, max_length=20)
    duration_seconds: float | None = Field(default=None, ge=0, le=86400)

    @field_validator("title", "transcript_text")
    @classmethod
    def non_empty_optional(cls, value: str | None) -> str | None:
        if value is None:
            return value
        value = value.strip()
        if not value:
            raise ValueError("must not be empty")
        return value


class TranscriptionResponse(TranscriptionBase):
    model_config = ConfigDict(from_attributes=True)
    id: int
    created_at: datetime
    updated_at: datetime


class PaginatedTranscriptions(BaseModel):
    items: list[TranscriptionResponse]
    total: int
    page: int
    page_size: int
    pages: int
