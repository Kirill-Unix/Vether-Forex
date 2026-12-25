from sqlalchemy import Column, Integer, String, Text, DateTime, ForeignKey
from sqlalchemy.sql import func
from sqlalchemy.orm import relationship
from app.database import Base


class Skill(Base):
    __tablename__ = "skills"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"))
    
    name = Column(String, nullable=False)
    category = Column(String)  # technical, psychological, risk_management, etc.
    description = Column(Text)
    
    level = Column(Integer, default=1)  # 1-10 skill level
    progress = Column(Integer, default=0)  # 0-100 percentage
    
    notes = Column(Text)
    resources = Column(Text)  # links to learning materials
    
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

    user = relationship("User")
