from pydantic import BaseModel
from datetime import datetime
from typing import Optional


class TradingSystemBase(BaseModel):
    title: str
    description: Optional[str] = None
    strategy: Optional[str] = None
    risk_management: Optional[str] = None
    entry_rules: Optional[str] = None
    exit_rules: Optional[str] = None
    notes: Optional[str] = None


class TradingSystemCreate(TradingSystemBase):
    pass


class TradingSystemUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    strategy: Optional[str] = None
    risk_management: Optional[str] = None
    entry_rules: Optional[str] = None
    exit_rules: Optional[str] = None
    notes: Optional[str] = None


class TradingSystemResponse(TradingSystemBase):
    id: int
    user_id: int
    created_at: datetime
    updated_at: Optional[datetime] = None
    
    class Config:
        from_attributes = True
