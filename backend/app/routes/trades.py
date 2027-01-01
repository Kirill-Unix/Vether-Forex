from datetime import date

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.constants import TRADE_STATUS_CLOSED
from app.database import get_db
from app.models.trade import Trade
from app.models.user import User
from app.schemas.trade import TradeCreate, TradeResponse, TradeUpdate
from app.services.trades import (
    build_detailed_statistics,
    build_summary,
    derive_trade_fields,
    ensure_closed_trade_exit_date,
    finalize_trade,
    get_trades_for_user,
)
from app.utils.auth import get_current_user
from app.utils.crud import apply_partial_update, delete_item, get_owned_or_404

router = APIRouter(prefix="/trades", tags=["Trades"])

TRADE_NOT_FOUND = "Trade not found"
TRADE_DELETED_MESSAGE = "Trade deleted successfully"


@router.get("/stats/summary")
async def get_trade_statistics(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    trades = get_trades_for_user(db, current_user.id, TRADE_STATUS_CLOSED)
    return build_summary(trades)


@router.get("/stats/detailed")
async def get_detailed_statistics(
    start_date: date | None = None,
    end_date: date | None = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    all_trades = get_trades_for_user(db, current_user.id)
    return build_detailed_statistics(all_trades, start_date, end_date)


@router.post("/", response_model=TradeResponse)
async def create_trade(
    trade: TradeCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    fields = trade.model_dump(exclude_unset=True)
    db_trade = Trade(**fields, user_id=current_user.id)
    derive_trade_fields(db_trade, set(fields))
    finalize_trade(db_trade)
    db.add(db_trade)
    db.commit()
    db.refresh(db_trade)
    return db_trade


@router.get("/", response_model=list[TradeResponse])
async def get_trades(
    skip: int = 0,
    limit: int = 100,
    status_filter: str | None = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    query = db.query(Trade).filter(Trade.user_id == current_user.id)
    if status_filter:
        query = query.filter(Trade.status == status_filter)
    return (
        query.order_by(Trade.created_at.desc(), Trade.id.desc())
        .offset(skip)
        .limit(limit)
        .all()
    )


@router.get("/{trade_id}", response_model=TradeResponse)
async def get_trade(
    trade_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return get_owned_or_404(db, Trade, trade_id, current_user.id, TRADE_NOT_FOUND)


@router.put("/{trade_id}", response_model=TradeResponse)
async def update_trade(
    trade_id: int,
    trade: TradeUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    db_trade = get_owned_or_404(
        db, Trade, trade_id, current_user.id, TRADE_NOT_FOUND
    )
    fields = trade.model_dump(exclude_unset=True)
    apply_partial_update(db_trade, fields)
    derive_trade_fields(db_trade, set(fields))
    ensure_closed_trade_exit_date(db_trade)
    db.commit()
    db.refresh(db_trade)
    return db_trade


@router.delete("/{trade_id}")
async def delete_trade(
    trade_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    trade = get_owned_or_404(db, Trade, trade_id, current_user.id, TRADE_NOT_FOUND)
    delete_item(db, trade)
    return {"message": TRADE_DELETED_MESSAGE}
