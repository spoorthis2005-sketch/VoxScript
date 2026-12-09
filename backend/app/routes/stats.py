from fastapi import APIRouter, Depends
from sqlalchemy import func
from sqlalchemy.orm import Session
from app.database import get_db
from app.models.transcription import Transcription

router = APIRouter(prefix="/api", tags=["dashboard"])


@router.get("/stats")
def stats(db: Session = Depends(get_db)):
    count, duration = db.query(func.count(Transcription.id), func.coalesce(func.sum(Transcription.duration_seconds), 0)).one()
    languages = db.query(Transcription.detected_language, func.count(Transcription.id)).group_by(Transcription.detected_language).all()
    return {
        "total_transcriptions": count,
        "total_duration_seconds": float(duration or 0),
        "language_distribution": {language or "unknown": amount for language, amount in languages},
    }
