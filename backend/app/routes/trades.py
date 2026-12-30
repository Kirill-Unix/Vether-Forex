from datetime import date, datetime, timezone
from typing import Dict, List, Optional, Set

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.trade import Trade
from app.models.user import User
from app.schemas.trade import TradeCreate, TradeResponse, TradeUpdate
from app.utils.auth import get_current_user
from app.utils.crud import apply_partial_update, get_owned_or_404
from app.utils.errors import ErrorCode, api_error

router = APIRouter(prefix="/trades", tags=["Trades"])


def resolve_outcome(trade: Trade) -> Optional[str]:
    if trade.outcome:
        return trade.outcome
    if trade.profit_loss is None:
        return None
    if trade.profit_loss > 0:
        return "win"
    if trade.profit_loss < 0:
        return "loss"
    return "breakeven"


def trade_moment(trade: Trade) -> Optional[datetime]:
    return trade.exit_date or trade.entry_date or trade.created_at


def trade_brief(trade: Optional[Trade]) -> Optional[Dict]:
    if trade is None:
        return None
    return {
        "id": trade.id,
        "pair": trade.pair,
        "direction": trade.direction,
        "outcome": resolve_outcome(trade),
        "profitLoss": round(trade.profit_loss or 0, 2),
    }


def derive_trade_fields(trade: Trade, explicit_fields: Set[str]) -> None:
    if trade.status is None:
        trade.status = "open"

    if trade.profit_loss is not None:
        outcome_changed = "profit_loss" in explicit_fields and "outcome" not in explicit_fields
        if trade.outcome is None or outcome_changed:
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

    price_changed = "exit_price" in explicit_fields or "profit_loss" in explicit_fields
    if (
        trade.status == "open"
        and "status" not in explicit_fields
        and price_changed
        and (trade.exit_price is not None or trade.profit_loss is not None)
    ):
        trade.status = "closed"


def finalize_trade(trade: Trade) -> None:
    if trade.entry_date is None:
        trade.entry_date = datetime.now(timezone.utc)
    if trade.status == "closed" and trade.exit_date is None:
        trade.exit_date = datetime.now(timezone.utc)


def build_summary(trades: List[Trade]) -> Dict:
    outcomes = [resolve_outcome(trade) for trade in trades]
    total_trades = len(trades)
    winning_trades = sum(1 for outcome in outcomes if outcome == "win")
    losing_trades = sum(1 for outcome in outcomes if outcome == "loss")

    win_rate = (winning_trades / total_trades * 100) if total_trades > 0 else 0
    total_profit = sum(trade.profit_loss or 0 for trade in trades)
    avg_profit = total_profit / total_trades if total_trades > 0 else 0

    rr_values = [trade.rr_ratio for trade in trades if trade.rr_ratio is not None]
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


def direction_stats(trades: List[Trade], direction: str) -> Dict:
    filtered = [trade for trade in trades if (trade.direction or "").upper() == direction]
    outcomes = [resolve_outcome(trade) for trade in filtered]
    total = len(filtered)
    wins = sum(1 for outcome in outcomes if outcome == "win")
    losses = sum(1 for outcome in outcomes if outcome == "loss")
    profit = sum(trade.profit_loss or 0 for trade in filtered)
    return {
        "total": total,
        "wins": wins,
        "losses": losses,
        "winRate": round(wins / total * 100, 2) if total > 0 else 0,
        "profit": round(profit, 2),
    }


def group_by_period(trades: List[Trade], key_getter, key_name: str) -> List[Dict]:
    groups: Dict[str, Dict] = {}
    for trade in trades:
        moment = trade_moment(trade)
        if moment is None:
            continue
        key = key_getter(moment)
        entry = groups.setdefault(
            key,
            {key_name: key, "trades": 0, "wins": 0, "profit": 0.0},
        )
        entry["trades"] += 1
        if resolve_outcome(trade) == "win":
            entry["wins"] += 1
        entry["profit"] += trade.profit_loss or 0

    result = []
    for entry in groups.values():
        entry["winRate"] = (
            round(entry["wins"] / entry["trades"] * 100, 2) if entry["trades"] > 0 else 0
        )
        entry["profit"] = round(entry["profit"], 2)
        result.append(entry)
    result.sort(key=lambda item: item[key_name])
    return result


def filter_trades_by_period(
    trades: List[Trade],
    start_date: Optional[date],
    end_date: Optional[date],
) -> List[Trade]:
    if not start_date and not end_date:
        return trades

    def in_period(trade: Trade) -> bool:
        moment = trade_moment(trade)
        if moment is None:
            return False
        day = moment.date()
        if start_date and day < start_date:
            return False
        if end_date and day > end_date:
            return False
        return True

    return [trade for trade in trades if in_period(trade)]


def build_equity_curve(trades: List[Trade]) -> List[Dict]:
    curve = []
    cumulative = 0.0
    for trade in trades:
        cumulative += trade.profit_loss or 0
        moment = trade_moment(trade)
        curve.append({
            "id": trade.id,
            "date": moment.date().isoformat() if moment else None,
            "pair": trade.pair,
            "direction": trade.direction,
            "outcome": resolve_outcome(trade),
            "profitLoss": round(trade.profit_loss or 0, 2),
            "value": round(cumulative, 2),
            "entryPrice": trade.entry_price,
            "exitPrice": trade.exit_price,
            "lotSize": trade.lot_size,
            "rrRatio": trade.rr_ratio,
            "notes": trade.notes,
        })
    return curve


def build_pair_stats(trades: List[Trade]) -> List[Dict]:
    pairs: Dict[str, Dict] = {}
    for trade in trades:
        entry = pairs.setdefault(
            trade.pair,
            {
                "pair": trade.pair,
                "total": 0,
                "wins": 0,
                "losses": 0,
                "breakeven": 0,
                "profit": 0.0,
            },
        )
        entry["total"] += 1
        outcome = resolve_outcome(trade)
        if outcome == "win":
            entry["wins"] += 1
        elif outcome == "loss":
            entry["losses"] += 1
        elif outcome == "breakeven":
            entry["breakeven"] += 1
        entry["profit"] += trade.profit_loss or 0

    result = []
    for entry in pairs.values():
        entry["winRate"] = (
            round(entry["wins"] / entry["total"] * 100, 2) if entry["total"] > 0 else 0
        )
        entry["profit"] = round(entry["profit"], 2)
        result.append(entry)
    result.sort(key=lambda item: item["profit"], reverse=True)
    return result


@router.get("/stats/summary")
async def get_trade_statistics(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    trades = (
        db.query(Trade)
        .filter(Trade.user_id == current_user.id, Trade.status == "closed")
        .all()
    )
    return build_summary(trades)


@router.get("/stats/detailed")
async def get_detailed_statistics(
    start_date: Optional[date] = None,
    end_date: Optional[date] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    if start_date and end_date and start_date > end_date:
        raise api_error(400, ErrorCode.DATE_RANGE, "start_date must be before end_date")

    all_trades = db.query(Trade).filter(Trade.user_id == current_user.id).all()
    all_trades = filter_trades_by_period(all_trades, start_date, end_date)
    closed = [trade for trade in all_trades if trade.status == "closed"]

    summary = build_summary(closed)
    outcomes = [resolve_outcome(trade) for trade in closed]
    profits = [trade.profit_loss or 0 for trade in closed]

    gross_profit = sum(value for value in profits if value > 0)
    gross_loss = abs(sum(value for value in profits if value < 0))
    win_profits = [value for value in profits if value > 0]
    loss_profits = [value for value in profits if value < 0]
    avg_win = sum(win_profits) / len(win_profits) if win_profits else 0
    avg_loss = sum(loss_profits) / len(loss_profits) if loss_profits else 0

    chronological = sorted(closed, key=trade_moment)
    best_trade = max(closed, key=lambda trade: trade.profit_loss or 0) if closed else None
    worst_trade = min(closed, key=lambda trade: trade.profit_loss or 0) if closed else None

    return {
        **summary,
        "period": {
            "start": start_date.isoformat() if start_date else None,
            "end": end_date.isoformat() if end_date else None,
        },
        "breakevenTrades": sum(1 for outcome in outcomes if outcome == "breakeven"),
        "openTrades": sum(1 for trade in all_trades if trade.status == "open"),
        "cancelledTrades": sum(1 for trade in all_trades if trade.status == "cancelled"),
        "bestTrade": trade_brief(best_trade),
        "worstTrade": trade_brief(worst_trade),
        "avgWin": round(avg_win, 2),
        "avgLoss": round(avg_loss, 2),
        "profitFactor": round(gross_profit / gross_loss, 2) if gross_loss > 0 else None,
        "grossProfit": round(gross_profit, 2),
        "grossLoss": round(gross_loss, 2),
        "long": direction_stats(closed, "LONG"),
        "short": direction_stats(closed, "SHORT"),
        "byPair": build_pair_stats(closed),
        "equityCurve": build_equity_curve(chronological),
        "byMonth": group_by_period(
            chronological, lambda moment: moment.strftime("%Y-%m"), "month"
        ),
        "byDay": group_by_period(
            chronological, lambda moment: moment.date().isoformat(), "date"
        ),
    }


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


@router.get("/", response_model=List[TradeResponse])
async def get_trades(
    skip: int = 0,
    limit: int = 100,
    status_filter: Optional[str] = None,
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
    return get_owned_or_404(db, Trade, trade_id, current_user.id, "Trade not found")


@router.put("/{trade_id}", response_model=TradeResponse)
async def update_trade(
    trade_id: int,
    trade: TradeUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    db_trade = get_owned_or_404(db, Trade, trade_id, current_user.id, "Trade not found")
    fields = trade.model_dump(exclude_unset=True)
    apply_partial_update(db_trade, fields)
    derive_trade_fields(db_trade, set(fields))
    if db_trade.status == "closed" and db_trade.exit_date is None:
        db_trade.exit_date = datetime.now(timezone.utc)
    db.commit()
    db.refresh(db_trade)
    return db_trade


@router.delete("/{trade_id}")
async def delete_trade(
    trade_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    trade = get_owned_or_404(db, Trade, trade_id, current_user.id, "Trade not found")
    db.delete(trade)
    db.commit()
    return {"message": "Trade deleted successfully"}
