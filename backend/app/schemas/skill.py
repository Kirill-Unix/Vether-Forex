from pydantic import BaseModel
from datetime import datetime
from typing import Optional


class SkillBase(BaseModel):
    name: str
    category: Optional[str] = None
    description: Optional[str] = None
    level: int = 1
    progress: int = 0
    notes: Optional[str] = None
    resources: Optional[str] = None


class SkillCreate(SkillBase):
    pass


class SkillUpdate(BaseModel):
    name: Optional[str] = None
    category: Optional[str] = None
    description: Optional[str] = None
    level: Optional[int] = None
    progress: Optional[int] = None
    notes: Optional[str] = None
    resources: Optional[str] = None


class SkillResponse(SkillBase):
    id: int
    user_id: int
    created_at: datetime
    updated_at: Optional[datetime] = None
    
    class Config:
        from_attributes = True
