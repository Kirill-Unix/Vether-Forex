from collections.abc import Callable
from datetime import date, datetime, timezone

from sqlalchemy.orm import Session

from app.constants import (
    TRADE_DIRECTION_LONG,
    TRADE_DIRECTION_SHORT,
    TRADE_OUTCOME_BREAKEVEN,
    TRADE_OUTCOME_LOSS,
    TRADE_OUTCOME_WIN,
    TRADE_STATUS_CANCELLED,
    TRADE_STATUS_CLOSED,
    TRADE_STATUS_OPEN,
)
from app.models.trade import Trade
from app.utils.errors import ErrorCode, api_error

ROUND_PRECISION = 2
PERCENT = 100
PRICE_FIELDS = frozenset({"entry_price", "stop_loss", "take_profit", "direction"})


def resolve_outcome_for_profit(profit_loss: float | None) -> str | None:
    if profit_loss is None:
        return None
    if profit_loss > 0:
        return TRADE_OUTCOME_WIN
    if profit_loss < 0:
        return TRADE_OUTCOME_LOSS
    return TRADE_OUTCOME_BREAKEVEN


def resolve_outcome(trade: Trade) -> str | None:
    return trade.outcome or resolve_outcome_for_profit(trade.profit_loss)


def trade_moment(trade: Trade) -> datetime | None:
    return trade.exit_date or trade.entry_date or trade.created_at


def trade_brief(trade: Trade | None) -> dict | None:
    if trade is None:
        return None
    return {
        "id": trade.id,
        "pair": trade.pair,
        "direction": trade.direction,
        "outcome": resolve_outcome(trade),
        "profitLoss": round(trade.profit_loss or 0, ROUND_PRECISION),
    }


def calculate_rr_ratio(trade: Trade) -> float | None:
    if (
        trade.entry_price is None
        or trade.stop_loss is None
        or trade.take_profit is None
    ):
        return None

    if (trade.direction or "").upper() == TRADE_DIRECTION_SHORT:
        risk = trade.stop_loss - trade.entry_price
        reward = trade.entry_price - trade.take_profit
    else:
        risk = trade.entry_price - trade.stop_loss
        reward = trade.take_profit - trade.entry_price

    if risk <= 0 or reward <= 0:
        return None
    return round(reward / risk, ROUND_PRECISION)


def update_rr_ratio(trade: Trade, explicit_fields: set[str]) -> None:
    explicit_rr = "rr_ratio" in explicit_fields
    price_changed = bool(explicit_fields & PRICE_FIELDS)
    if trade.rr_ratio is not None and (explicit_rr or not price_changed):
        return

    rr_ratio = calculate_rr_ratio(trade)
    if rr_ratio is not None:
        trade.rr_ratio = rr_ratio


def should_close_trade(trade: Trade, explicit_fields: set[str]) -> bool:
    price_changed = "exit_price" in explicit_fields or "profit_loss" in explicit_fields
    return (
        trade.status == TRADE_STATUS_OPEN
        and "status" not in explicit_fields
        and price_changed
        and (trade.exit_price is not None or trade.profit_loss is not None)
    )


def derive_trade_fields(trade: Trade, explicit_fields: set[str]) -> None:
    if trade.status is None:
        trade.status = TRADE_STATUS_OPEN

    if trade.profit_loss is not None:
        outcome_changed = (
            "profit_loss" in explicit_fields and "outcome" not in explicit_fields
        )
        if trade.outcome is None or outcome_changed:
            trade.outcome = resolve_outcome_for_profit(trade.profit_loss)

    update_rr_ratio(trade, explicit_fields)

    if should_close_trade(trade, explicit_fields):
        trade.status = TRADE_STATUS_CLOSED


def ensure_closed_trade_exit_date(
    trade: Trade,
    now: datetime | None = None,
) -> None:
    if trade.status == TRADE_STATUS_CLOSED and trade.exit_date is None:
        trade.exit_date = now or datetime.now(timezone.utc)


def finalize_trade(trade: Trade) -> None:
    now = datetime.now(timezone.utc)
    if trade.entry_date is None:
        trade.entry_date = now
    ensure_closed_trade_exit_date(trade, now)


def build_summary(trades: list[Trade]) -> dict:
    outcomes = [resolve_outcome(trade) for trade in trades]
    total_trades = len(trades)
    winning_trades = sum(1 for outcome in outcomes if outcome == TRADE_OUTCOME_WIN)
    losing_trades = sum(1 for outcome in outcomes if outcome == TRADE_OUTCOME_LOSS)

    win_rate = winning_trades / total_trades * PERCENT if total_trades else 0
    total_profit = sum(trade.profit_loss or 0 for trade in trades)
    avg_profit = total_profit / total_trades if total_trades else 0

    rr_values = [trade.rr_ratio for trade in trades if trade.rr_ratio is not None]
    avg_rr = sum(rr_values) / len(rr_values) if rr_values else 0

    return {
        "totalTrades": total_trades,
        "winningTrades": winning_trades,
        "losingTrades": losing_trades,
        "winRate": round(win_rate, ROUND_PRECISION),
        "totalProfit": round(total_profit, ROUND_PRECISION),
        "avgProfit": round(avg_profit, ROUND_PRECISION),
        "avgRR": f"1:{avg_rr:.2f}" if rr_values else "0:0",
    }


def build_direction_stats(trades: list[Trade], direction: str) -> dict:
    filtered = [
        trade for trade in trades if (trade.direction or "").upper() == direction
    ]
    outcomes = [resolve_outcome(trade) for trade in filtered]
    total = len(filtered)
    wins = sum(1 for outcome in outcomes if outcome == TRADE_OUTCOME_WIN)
    losses = sum(1 for outcome in outcomes if outcome == TRADE_OUTCOME_LOSS)
    profit = sum(trade.profit_loss or 0 for trade in filtered)
    return {
        "total": total,
        "wins": wins,
        "losses": losses,
        "winRate": round(wins / total * PERCENT, ROUND_PRECISION) if total else 0,
        "profit": round(profit, ROUND_PRECISION),
    }


def group_by_period(
    trades: list[Trade],
    key_getter: Callable[[datetime], str],
    key_name: str,
) -> list[dict]:
    groups: dict[str, dict] = {}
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
        if resolve_outcome(trade) == TRADE_OUTCOME_WIN:
            entry["wins"] += 1
        entry["profit"] += trade.profit_loss or 0

    result = []
    for entry in groups.values():
        entry["winRate"] = (
            round(entry["wins"] / entry["trades"] * PERCENT, ROUND_PRECISION)
            if entry["trades"]
            else 0
        )
        entry["profit"] = round(entry["profit"], ROUND_PRECISION)
        result.append(entry)
    result.sort(key=lambda item: item[key_name])
    return result


def filter_trades_by_period(
    trades: list[Trade],
    start_date: date | None,
    end_date: date | None,
) -> list[Trade]:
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


def build_equity_curve(trades: list[Trade]) -> list[dict]:
    curve = []
    cumulative = 0.0
    for trade in trades:
        cumulative += trade.profit_loss or 0
        moment = trade_moment(trade)
        curve.append(
            {
                "id": trade.id,
                "date": moment.date().isoformat() if moment else None,
                "pair": trade.pair,
                "direction": trade.direction,
                "outcome": resolve_outcome(trade),
                "profitLoss": round(trade.profit_loss or 0, ROUND_PRECISION),
                "value": round(cumulative, ROUND_PRECISION),
                "entryPrice": trade.entry_price,
                "exitPrice": trade.exit_price,
                "lotSize": trade.lot_size,
                "rrRatio": trade.rr_ratio,
                "notes": trade.notes,
            }
        )
    return curve


def build_pair_stats(trades: list[Trade]) -> list[dict]:
    pairs: dict[str, dict] = {}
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
        if outcome == TRADE_OUTCOME_WIN:
            entry["wins"] += 1
        elif outcome == TRADE_OUTCOME_LOSS:
            entry["losses"] += 1
        elif outcome == TRADE_OUTCOME_BREAKEVEN:
            entry["breakeven"] += 1
        entry["profit"] += trade.profit_loss or 0

    result = []
    for entry in pairs.values():
        entry["winRate"] = (
            round(entry["wins"] / entry["total"] * PERCENT, ROUND_PRECISION)
            if entry["total"]
            else 0
        )
        entry["profit"] = round(entry["profit"], ROUND_PRECISION)
        result.append(entry)
    result.sort(key=lambda item: item["profit"], reverse=True)
    return result


def get_trades_for_user(
    db: Session,
    user_id: int,
    status: str | None = None,
) -> list[Trade]:
    query = db.query(Trade).filter(Trade.user_id == user_id)
    if status:
        query = query.filter(Trade.status == status)
    return query.all()


def validate_date_range(start_date: date | None, end_date: date | None) -> None:
    if start_date and end_date and start_date > end_date:
        raise api_error(400, ErrorCode.DATE_RANGE, "start_date must be before end_date")


def build_period_payload(
    start_date: date | None,
    end_date: date | None,
) -> dict:
    return {
        "start": start_date.isoformat() if start_date else None,
        "end": end_date.isoformat() if end_date else None,
    }


def calculate_profit_metrics(trades: list[Trade]) -> dict:
    profits = [trade.profit_loss or 0 for trade in trades]
    win_profits = [value for value in profits if value > 0]
    loss_profits = [value for value in profits if value < 0]
    gross_profit = sum(win_profits)
    gross_loss = abs(sum(loss_profits))
    avg_win = sum(win_profits) / len(win_profits) if win_profits else 0
    avg_loss = sum(loss_profits) / len(loss_profits) if loss_profits else 0
    return {
        "avgWin": round(avg_win, ROUND_PRECISION),
        "avgLoss": round(avg_loss, ROUND_PRECISION),
        "profitFactor": (
            round(gross_profit / gross_loss, ROUND_PRECISION) if gross_loss > 0 else None
        ),
        "grossProfit": round(gross_profit, ROUND_PRECISION),
        "grossLoss": round(gross_loss, ROUND_PRECISION),
    }


def count_trade_stats(
    filtered_trades: list[Trade],
    closed_trades: list[Trade],
) -> dict:
    outcomes = [resolve_outcome(trade) for trade in closed_trades]
    return {
        "breakevenTrades": sum(
            1 for outcome in outcomes if outcome == TRADE_OUTCOME_BREAKEVEN
        ),
        "openTrades": sum(
            1 for trade in filtered_trades if trade.status == TRADE_STATUS_OPEN
        ),
        "cancelledTrades": sum(
            1 for trade in filtered_trades if trade.status == TRADE_STATUS_CANCELLED
        ),
    }


def build_detail_sections(
    closed_trades: list[Trade],
    chronological: list[Trade],
) -> dict:
    return {
        "long": build_direction_stats(closed_trades, TRADE_DIRECTION_LONG),
        "short": build_direction_stats(closed_trades, TRADE_DIRECTION_SHORT),
        "byPair": build_pair_stats(closed_trades),
        "equityCurve": build_equity_curve(chronological),
        "byMonth": group_by_period(
            chronological,
            lambda moment: moment.strftime("%Y-%m"),
            "month",
        ),
        "byDay": group_by_period(
            chronological,
            lambda moment: moment.date().isoformat(),
            "date",
        ),
    }


def build_detailed_statistics(
    all_trades: list[Trade],
    start_date: date | None,
    end_date: date | None,
) -> dict:
    validate_date_range(start_date, end_date)
    filtered_trades = filter_trades_by_period(all_trades, start_date, end_date)
    closed = [trade for trade in filtered_trades if trade.status == TRADE_STATUS_CLOSED]
    chronological = sorted(closed, key=trade_moment)
    best_trade = max(closed, key=lambda trade: trade.profit_loss or 0) if closed else None
    worst_trade = min(closed, key=lambda trade: trade.profit_loss or 0) if closed else None

    return {
        **build_summary(closed),
        "period": build_period_payload(start_date, end_date),
        **count_trade_stats(filtered_trades, closed),
        "bestTrade": trade_brief(best_trade),
        "worstTrade": trade_brief(worst_trade),
        **calculate_profit_metrics(closed),
        **build_detail_sections(closed, chronological),
    }
