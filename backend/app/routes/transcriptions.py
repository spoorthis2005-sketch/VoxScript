from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import desc, func, or_
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.transcription import Transcription
from app.schemas.transcription import (
    TranscriptionCreate, TranscriptionUpdate, TranscriptionResponse, PaginatedTranscriptions,
)

router = APIRouter(prefix="/api/transcriptions", tags=["transcriptions"])


@router.get("", response_model=PaginatedTranscriptions)
def list_transcriptions(
    page: int = Query(1, ge=1), page_size: int = Query(10, ge=1, le=100),
    search: str | None = None, language: str | None = None, sort: str = Query("newest", pattern="^(newest|oldest)$"),
    db: Session = Depends(get_db),
):
    query = db.query(Transcription)
    if search:
        pattern = f"%{search.strip()}%"
        query = query.filter(or_(Transcription.title.ilike(pattern), Transcription.transcript_text.ilike(pattern)))
    if language:
        query = query.filter(Transcription.detected_language == language)
    total = query.count()
    query = query.order_by(desc(Transcription.created_at) if sort == "newest" else Transcription.created_at)
    items = query.offset((page - 1) * page_size).limit(page_size).all()
    return PaginatedTranscriptions(items=items, total=total, page=page, page_size=page_size, pages=(total + page_size - 1) // page_size)


@router.post("", response_model=TranscriptionResponse, status_code=201)
def create_transcription(payload: TranscriptionCreate, db: Session = Depends(get_db)):
    item = Transcription(**payload.model_dump())
    db.add(item)
    db.commit()
    db.refresh(item)
    return item


@router.get("/{item_id}", response_model=TranscriptionResponse)
def get_transcription(item_id: int, db: Session = Depends(get_db)):
    item = db.get(Transcription, item_id)
    if not item:
        raise HTTPException(status_code=404, detail="Transcription not found")
    return item


@router.put("/{item_id}", response_model=TranscriptionResponse)
def update_transcription(item_id: int, payload: TranscriptionUpdate, db: Session = Depends(get_db)):
    item = db.get(Transcription, item_id)
    if not item:
        raise HTTPException(status_code=404, detail="Transcription not found")
    updates = payload.model_dump(exclude_unset=True)
    for key, value in updates.items():
        setattr(item, key, value)
    db.commit()
    db.refresh(item)
    return item


@router.delete("/{item_id}", status_code=204)
def delete_transcription(item_id: int, db: Session = Depends(get_db)):
    item = db.get(Transcription, item_id)
    if not item:
        raise HTTPException(status_code=404, detail="Transcription not found")
    db.delete(item)
    db.commit()
