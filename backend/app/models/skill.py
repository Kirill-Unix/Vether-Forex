from sqlalchemy import Column, DateTime, ForeignKey, Integer, String, Text
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func

from app.constants import DEFAULT_SKILL_LEVEL, DEFAULT_SKILL_PROGRESS
from app.database import Base


class Skill(Base):
    __tablename__ = "skills"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"))

    name = Column(String, nullable=False)
    category = Column(String)
    description = Column(Text)

    level = Column(Integer, default=DEFAULT_SKILL_LEVEL)
    progress = Column(Integer, default=DEFAULT_SKILL_PROGRESS)

    notes = Column(Text)
    resources = Column(Text)

    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

    user = relationship("User")
