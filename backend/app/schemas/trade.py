from datetime import date, datetime
from typing import Annotated, Optional
from pydantic import BaseModel, BeforeValidator


def normalize_date_or_datetime(value: object) -> object:
    if isinstance(value, str):
        try:
            parsed = date.fromisoformat(value)
        except ValueError:
            return value
        return datetime(parsed.year, parsed.month, parsed.day)
    if isinstance(value, date) and not isinstance(value, datetime):
        return datetime(value.year, value.month, value.day)
    return value


TradeDate = Annotated[Optional[datetime], BeforeValidator(normalize_date_or_datetime)]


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
    entry_date: TradeDate = None
    exit_date: TradeDate = None
    strategy_used: Optional[str] = None
    timeframe: Optional[str] = None
    setup_type: Optional[str] = None
    notes: Optional[str] = None
    mistakes: Optional[str] = None
    lessons_learned: Optional[str] = None
    screenshot_url: Optional[str] = None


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
    entry_date: TradeDate = None
    exit_date: TradeDate = None
    strategy_used: Optional[str] = None
    timeframe: Optional[str] = None
    setup_type: Optional[str] = None
    notes: Optional[str] = None
    mistakes: Optional[str] = None
    lessons_learned: Optional[str] = None
    screenshot_url: Optional[str] = None


class TradeResponse(TradeBase):
    id: int
    user_id: int
    created_at: datetime
    updated_at: Optional[datetime] = None
    
    class Config:
        from_attributes = True
