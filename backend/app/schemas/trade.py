from datetime import date, datetime
from typing import Annotated

from pydantic import BaseModel, BeforeValidator, ConfigDict

from app.constants import DEFAULT_TRADE_STATUS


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


TradeDate = Annotated[
    datetime | None,
    BeforeValidator(normalize_date_or_datetime),
]


class TradeBase(BaseModel):
    pair: str
    direction: str
    entry_price: float
    stop_loss: float | None = None
    take_profit: float | None = None
    exit_price: float | None = None
    lot_size: float | None = None
    profit_loss: float | None = None
    rr_ratio: float | None = None
    status: str = DEFAULT_TRADE_STATUS
    outcome: str | None = None
    entry_date: TradeDate = None
    exit_date: TradeDate = None
    strategy_used: str | None = None
    timeframe: str | None = None
    setup_type: str | None = None
    notes: str | None = None
    mistakes: str | None = None
    lessons_learned: str | None = None
    screenshot_url: str | None = None


class TradeCreate(TradeBase):
    pass


class TradeUpdate(BaseModel):
    pair: str | None = None
    direction: str | None = None
    entry_price: float | None = None
    stop_loss: float | None = None
    take_profit: float | None = None
    exit_price: float | None = None
    lot_size: float | None = None
    profit_loss: float | None = None
    rr_ratio: float | None = None
    status: str | None = None
    outcome: str | None = None
    entry_date: TradeDate = None
    exit_date: TradeDate = None
    strategy_used: str | None = None
    timeframe: str | None = None
    setup_type: str | None = None
    notes: str | None = None
    mistakes: str | None = None
    lessons_learned: str | None = None
    screenshot_url: str | None = None


class TradeResponse(TradeBase):
    id: int
    user_id: int
    created_at: datetime
    updated_at: datetime | None = None

    model_config = ConfigDict(from_attributes=True)
