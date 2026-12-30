from pydantic import BaseModel, field_validator
from datetime import datetime
from typing import Optional


def normalize_date_or_datetime(value):
    # Date inputs send YYYY-MM-DD; accept it as midnight so the API stays forgiving
    if isinstance(value, str) and len(value) == 10 and value[4] == "-" and value[7] == "-":
        return f"{value}T00:00:00"
    return value


class TradeBase(BaseModel):
    pair: str
    direction: str
    entry_price: float
    stop_loss: Optional[float] = None
    take_profit: Optional[float] = None
    exit_price: Optional[float] = None
    lot_size: Optional[float] = None
    profit_loss: Optional[float] = None
    rr_ratio: Optional[float] = None
    status: str = "open"
    outcome: Optional[str] = None
    entry_date: Optional[datetime] = None
    exit_date: Optional[datetime] = None
    strategy_used: Optional[str] = None
    timeframe: Optional[str] = None
    setup_type: Optional[str] = None
    notes: Optional[str] = None
    mistakes: Optional[str] = None
    lessons_learned: Optional[str] = None
    screenshot_url: Optional[str] = None

    @field_validator("entry_date", "exit_date", mode="before")
    @classmethod
    def accept_date_only(cls, value):
        return normalize_date_or_datetime(value)


class TradeCreate(TradeBase):
    pass


class TradeUpdate(BaseModel):
    pair: Optional[str] = None
    direction: Optional[str] = None
    entry_price: Optional[float] = None
    stop_loss: Optional[float] = None
    take_profit: Optional[float] = None
    exit_price: Optional[float] = None
    lot_size: Optional[float] = None
    profit_loss: Optional[float] = None
    rr_ratio: Optional[float] = None
    status: Optional[str] = None
    outcome: Optional[str] = None
    entry_date: Optional[datetime] = None
    exit_date: Optional[datetime] = None
    strategy_used: Optional[str] = None
    timeframe: Optional[str] = None
    setup_type: Optional[str] = None
    notes: Optional[str] = None
    mistakes: Optional[str] = None
    lessons_learned: Optional[str] = None
    screenshot_url: Optional[str] = None

    @field_validator("entry_date", "exit_date", mode="before")
    @classmethod
    def accept_date_only(cls, value):
        return normalize_date_or_datetime(value)


class TradeResponse(TradeBase):
    id: int
    user_id: int
    created_at: datetime
    updated_at: Optional[datetime] = None
    
    class Config:
        from_attributes = True
