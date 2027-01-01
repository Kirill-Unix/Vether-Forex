from datetime import datetime

from pydantic import BaseModel, ConfigDict


class TradingSystemBase(BaseModel):
    title: str
    description: str | None = None
    strategy: str | None = None
    risk_management: str | None = None
    entry_rules: str | None = None
    exit_rules: str | None = None
    notes: str | None = None


class TradingSystemCreate(TradingSystemBase):
    pass


class TradingSystemUpdate(BaseModel):
    title: str | None = None
    description: str | None = None
    strategy: str | None = None
    risk_management: str | None = None
    entry_rules: str | None = None
    exit_rules: str | None = None
    notes: str | None = None


class TradingSystemResponse(TradingSystemBase):
    id: int
    user_id: int
    created_at: datetime
    updated_at: datetime | None = None

    model_config = ConfigDict(from_attributes=True)
