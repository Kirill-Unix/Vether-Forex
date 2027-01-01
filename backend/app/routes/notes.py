from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.note import Note
from app.models.user import User
from app.schemas.note import NoteCreate, NoteResponse, NoteUpdate
from app.utils.auth import get_current_user
from app.utils.crud import (
    create_owned_item,
    delete_item,
    get_owned_or_404,
    update_item,
)

router = APIRouter(prefix="/notes", tags=["Notes"])

NOTE_NOT_FOUND = "Note not found"
NOTE_DELETED_MESSAGE = "Note deleted successfully"


@router.post("/", response_model=NoteResponse)
async def create_note(
    note: NoteCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return create_owned_item(db, Note, note.model_dump(), current_user.id)


@router.get("/", response_model=list[NoteResponse])
async def get_notes(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return (
        db.query(Note)
        .filter(Note.user_id == current_user.id)
        .order_by(Note.is_pinned.desc(), Note.created_at.desc())
        .all()
    )


@router.get("/{note_id}", response_model=NoteResponse)
async def get_note(
    note_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return get_owned_or_404(db, Note, note_id, current_user.id, NOTE_NOT_FOUND)


@router.put("/{note_id}", response_model=NoteResponse)
async def update_note(
    note_id: int,
    note: NoteUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    db_note = get_owned_or_404(db, Note, note_id, current_user.id, NOTE_NOT_FOUND)
    return update_item(db, db_note, note.model_dump(exclude_unset=True))


@router.delete("/{note_id}")
async def delete_note(
    note_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    note = get_owned_or_404(db, Note, note_id, current_user.id, NOTE_NOT_FOUND)
    delete_item(db, note)
    return {"message": NOTE_DELETED_MESSAGE}
