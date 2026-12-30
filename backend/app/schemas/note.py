from datetime import datetime

from pydantic import BaseModel, ConfigDict

from app.constants import DEFAULT_NOTE_PINNED


class NoteBase(BaseModel):
    title: str
    content: str
    category: str | None = None
    tags: str | None = None
    is_pinned: int = DEFAULT_NOTE_PINNED


class NoteCreate(NoteBase):
    pass


class NoteUpdate(BaseModel):
    title: str | None = None
    content: str | None = None
    category: str | None = None
    tags: str | None = None
    is_pinned: int | None = None


class NoteResponse(NoteBase):
    id: int
    user_id: int
    created_at: datetime
    updated_at: datetime | None = None

    model_config = ConfigDict(from_attributes=True)
