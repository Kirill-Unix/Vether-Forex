from datetime import datetime

from pydantic import BaseModel, ConfigDict

from app.constants import DEFAULT_SKILL_LEVEL, DEFAULT_SKILL_PROGRESS


class SkillBase(BaseModel):
    name: str
    category: str | None = None
    description: str | None = None
    level: int = DEFAULT_SKILL_LEVEL
    progress: int = DEFAULT_SKILL_PROGRESS
    notes: str | None = None
    resources: str | None = None


class SkillCreate(SkillBase):
    pass


class SkillUpdate(BaseModel):
    name: str | None = None
    category: str | None = None
    description: str | None = None
    level: int | None = None
    progress: int | None = None
    notes: str | None = None
    resources: str | None = None


class SkillResponse(SkillBase):
    id: int
    user_id: int
    created_at: datetime
    updated_at: datetime | None = None

    model_config = ConfigDict(from_attributes=True)
