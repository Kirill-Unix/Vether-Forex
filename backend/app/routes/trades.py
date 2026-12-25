from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List, Optional
from datetime import datetime, timezone, date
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


def build_summary(trades: List[Trade]):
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


def direction_stats(trades: List[Trade], direction: str):
    filtered = [t for t in trades if (t.direction or "").upper() == direction]
    outcomes = [resolve_outcome(t) for t in filtered]
    total = len(filtered)
    wins = sum(1 for o in outcomes if o == "win")
    losses = sum(1 for o in outcomes if o == "loss")
    profit = sum(t.profit_loss or 0 for t in filtered)
    return {
        "total": total,
        "wins": wins,
        "losses": losses,
        "winRate": round(wins / total * 100, 2) if total > 0 else 0,
        "profit": round(profit, 2),
    }


def trade_moment(trade: Trade):
    return trade.exit_date or trade.entry_date or trade.created_at


def trade_brief(trade: Trade):
    if trade is None:
        return None
    return {
        "id": trade.id,
        "pair": trade.pair,
        "direction": trade.direction,
        "outcome": resolve_outcome(trade),
        "profitLoss": round(trade.profit_loss or 0, 2),
    }


def group_by_period(trades: List[Trade], key_getter, key_name: str):
    groups = {}
    for t in trades:
        moment = trade_moment(t)
        if moment is None:
            continue
        key = key_getter(moment)
        entry = groups.setdefault(key, {key_name: key, "trades": 0, "wins": 0, "profit": 0.0})
        entry["trades"] += 1
        if resolve_outcome(t) == "win":
            entry["wins"] += 1
        entry["profit"] += t.profit_loss or 0

    result = []
    for entry in groups.values():
        entry["winRate"] = round(entry["wins"] / entry["trades"] * 100, 2) if entry["trades"] > 0 else 0
        entry["profit"] = round(entry["profit"], 2)
        result.append(entry)
    result.sort(key=lambda x: x[key_name])
    return result


@router.get("/stats/summary")
async def get_trade_statistics(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    trades = db.query(Trade).filter(
        Trade.user_id == current_user.id,
        Trade.status == "closed"
    ).all()
    return build_summary(trades)


@router.get("/stats/detailed")
async def get_detailed_statistics(
    start_date: Optional[date] = None,
    end_date: Optional[date] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    if start_date and end_date and start_date > end_date:
        raise HTTPException(status_code=400, detail="start_date must be before end_date")

    all_trades = db.query(Trade).filter(Trade.user_id == current_user.id).all()

    if start_date or end_date:
        def in_period(trade: Trade):
            moment = trade_moment(trade)
            if moment is None:
                return False
            day = moment.date()
            if start_date and day < start_date:
                return False
            if end_date and day > end_date:
                return False
            return True

        all_trades = [t for t in all_trades if in_period(t)]

    closed = [t for t in all_trades if t.status == "closed"]

    summary = build_summary(closed)
    outcomes = [resolve_outcome(t) for t in closed]

    breakeven = sum(1 for o in outcomes if o == "breakeven")
    open_count = sum(1 for t in all_trades if t.status == "open")
    cancelled_count = sum(1 for t in all_trades if t.status == "cancelled")

    profits = [t.profit_loss or 0 for t in closed]
    gross_profit = sum(p for p in profits if p > 0)
    gross_loss = abs(sum(p for p in profits if p < 0))
    win_profits = [p for p in profits if p > 0]
    loss_profits = [p for p in profits if p < 0]

    avg_win = sum(win_profits) / len(win_profits) if win_profits else 0
    avg_loss = sum(loss_profits) / len(loss_profits) if loss_profits else 0
    profit_factor = round(gross_profit / gross_loss, 2) if gross_loss > 0 else None

    best_trade = max(closed, key=lambda t: t.profit_loss or 0) if closed else None
    worst_trade = min(closed, key=lambda t: t.profit_loss or 0) if closed else None

    pairs = {}
    for t in closed:
        key = t.pair
        entry = pairs.setdefault(
            key,
            {"pair": key, "total": 0, "wins": 0, "losses": 0, "breakeven": 0, "profit": 0.0},
        )
        entry["total"] += 1
        outcome = resolve_outcome(t)
        if outcome == "win":
            entry["wins"] += 1
        elif outcome == "loss":
            entry["losses"] += 1
        elif outcome == "breakeven":
            entry["breakeven"] += 1
        entry["profit"] += t.profit_loss or 0

    by_pair = []
    for entry in pairs.values():
        entry["winRate"] = round(entry["wins"] / entry["total"] * 100, 2) if entry["total"] > 0 else 0
        entry["profit"] = round(entry["profit"], 2)
        by_pair.append(entry)
    by_pair.sort(key=lambda x: x["profit"], reverse=True)

    chronological = sorted(closed, key=trade_moment)
    equity_curve = []
    cumulative = 0.0
    for t in chronological:
        cumulative += t.profit_loss or 0
        moment = trade_moment(t)
        equity_curve.append({
            "id": t.id,
            "date": moment.date().isoformat() if moment else None,
            "pair": t.pair,
            "direction": t.direction,
            "outcome": resolve_outcome(t),
            "profitLoss": round(t.profit_loss or 0, 2),
            "value": round(cumulative, 2),
            "entryPrice": t.entry_price,
            "exitPrice": t.exit_price,
            "lotSize": t.lot_size,
            "rrRatio": t.rr_ratio,
            "notes": t.notes,
        })

    by_month = group_by_period(chronological, lambda m: m.strftime("%Y-%m"), "month")
    by_day = group_by_period(chronological, lambda m: m.date().isoformat(), "date")

    return {
        **summary,
        "period": {
            "start": start_date.isoformat() if start_date else None,
            "end": end_date.isoformat() if end_date else None,
        },
        "breakevenTrades": breakeven,
        "openTrades": open_count,
        "cancelledTrades": cancelled_count,
        "bestTrade": trade_brief(best_trade),
        "worstTrade": trade_brief(worst_trade),
        "avgWin": round(avg_win, 2),
        "avgLoss": round(avg_loss, 2),
        "profitFactor": profit_factor,
        "grossProfit": round(gross_profit, 2),
        "grossLoss": round(gross_loss, 2),
        "long": direction_stats(closed, "LONG"),
        "short": direction_stats(closed, "SHORT"),
        "byPair": by_pair,
        "equityCurve": equity_curve,
        "byMonth": by_month,
        "byDay": by_day,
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
