from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List
from datetime import datetime, timezone
from app.database import get_db
from app.models.user import User
from app.models.trade import Trade
from app.schemas.trade import TradeCreate, TradeUpdate, TradeResponse
from app.utils.auth import get_current_user

router = APIRouter(prefix="/trades", tags=["Trades"])


def derive_trade_fields(trade: Trade, explicit_fields: set):
    if trade.status is None:
        trade.status = "open"

    if trade.profit_loss is not None:
        if trade.outcome is None or ("profit_loss" in explicit_fields and "outcome" not in explicit_fields):
            if trade.profit_loss > 0:
                trade.outcome = "win"
            elif trade.profit_loss < 0:
                trade.outcome = "loss"
            else:
                trade.outcome = "breakeven"

    price_fields = {"entry_price", "stop_loss", "take_profit", "direction"}
    if trade.rr_ratio is None or ("rr_ratio" not in explicit_fields and explicit_fields & price_fields):
        if (
            trade.entry_price is not None
            and trade.stop_loss is not None
            and trade.take_profit is not None
        ):
            if (trade.direction or "").upper() == "SHORT":
                risk = trade.stop_loss - trade.entry_price
                reward = trade.entry_price - trade.take_profit
            else:
                risk = trade.entry_price - trade.stop_loss
                reward = trade.take_profit - trade.entry_price
            if risk > 0 and reward > 0:
                trade.rr_ratio = round(reward / risk, 2)

    if (
        trade.status == "open"
        and "status" not in explicit_fields
        and ("exit_price" in explicit_fields or "profit_loss" in explicit_fields)
        and (trade.exit_price is not None or trade.profit_loss is not None)
    ):
        trade.status = "closed"


@router.get("/stats/summary")
async def get_trade_statistics(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    trades = db.query(Trade).filter(
        Trade.user_id == current_user.id,
        Trade.status == "closed"
    ).all()

    def resolve_outcome(trade: Trade):
        if trade.outcome:
            return trade.outcome
        if trade.profit_loss is None:
            return None
        if trade.profit_loss > 0:
            return "win"
        if trade.profit_loss < 0:
            return "loss"
        return "breakeven"

    outcomes = [resolve_outcome(t) for t in trades]
    total_trades = len(trades)
    winning_trades = sum(1 for o in outcomes if o == "win")
    losing_trades = sum(1 for o in outcomes if o == "loss")

    win_rate = (winning_trades / total_trades * 100) if total_trades > 0 else 0
    total_profit = sum(t.profit_loss or 0 for t in trades)
    avg_profit = total_profit / total_trades if total_trades > 0 else 0

    rr_values = [t.rr_ratio for t in trades if t.rr_ratio is not None]
    avg_rr = sum(rr_values) / len(rr_values) if rr_values else 0

    return {
        "totalTrades": total_trades,
        "winningTrades": winning_trades,
        "losingTrades": losing_trades,
        "winRate": round(win_rate, 2),
        "totalProfit": round(total_profit, 2),
        "avgProfit": round(avg_profit, 2),
        "avgRR": f"1:{avg_rr:.2f}" if rr_values else "0:0",
    }


@router.post("/", response_model=TradeResponse)
async def create_trade(
    trade: TradeCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    fields = trade.dict(exclude_unset=True)
    db_trade = Trade(**fields, user_id=current_user.id)
    if db_trade.entry_date is None:
        db_trade.entry_date = datetime.now(timezone.utc)
    derive_trade_fields(db_trade, set(fields.keys()))
    if db_trade.status == "closed" and db_trade.exit_date is None:
        db_trade.exit_date = datetime.now(timezone.utc)
    db.add(db_trade)
    db.commit()
    db.refresh(db_trade)
    return db_trade


@router.get("/", response_model=List[TradeResponse])
async def get_trades(
    skip: int = 0,
    limit: int = 100,
    status_filter: str = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    query = db.query(Trade).filter(Trade.user_id == current_user.id)

    if status_filter:
        query = query.filter(Trade.status == status_filter)

    trades = query.order_by(Trade.created_at.desc(), Trade.id.desc()).offset(skip).limit(limit).all()
    return trades


@router.get("/{trade_id}", response_model=TradeResponse)
async def get_trade(
    trade_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    trade = db.query(Trade).filter(
        Trade.id == trade_id,
        Trade.user_id == current_user.id
    ).first()

    if not trade:
        raise HTTPException(status_code=404, detail="Trade not found")

    return trade


@router.put("/{trade_id}", response_model=TradeResponse)
async def update_trade(
    trade_id: int,
    trade: TradeUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    db_trade = db.query(Trade).filter(
        Trade.id == trade_id,
        Trade.user_id == current_user.id
    ).first()

    if not db_trade:
        raise HTTPException(status_code=404, detail="Trade not found")

    fields = trade.dict(exclude_unset=True)
    for key, value in fields.items():
        setattr(db_trade, key, value)
    derive_trade_fields(db_trade, set(fields.keys()))
    if db_trade.status == "closed" and db_trade.exit_date is None:
        db_trade.exit_date = datetime.now(timezone.utc)

    db.commit()
    db.refresh(db_trade)
    return db_trade


@router.delete("/{trade_id}")
async def delete_trade(
    trade_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    trade = db.query(Trade).filter(
        Trade.id == trade_id,
        Trade.user_id == current_user.id
    ).first()

    if not trade:
        raise HTTPException(status_code=404, detail="Trade not found")

    db.delete(trade)
    db.commit()
    return {"message": "Trade deleted successfully"}
