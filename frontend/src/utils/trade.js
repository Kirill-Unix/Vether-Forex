import { todayISO } from './format'

export const TRADE_PAGE_SIZE = 50
const DEFAULT_DIRECTION = 'LONG'

const TRADE_STATUS = {
  OPEN: 'open',
  CLOSED: 'closed',
  CANCELLED: 'cancelled',
}

const TRADE_OUTCOME = {
  WIN: 'win',
  LOSS: 'loss',
  BREAKEVEN: 'breakeven',
}

const TRADE_DIRECTION = {
  LONG: 'LONG',
  SHORT: 'SHORT',
}

const STATUS_CLASS = {
  [TRADE_STATUS.OPEN]: 'badge-info',
  [TRADE_STATUS.CLOSED]: 'badge-success',
  [TRADE_STATUS.CANCELLED]: 'badge-danger',
}

const STATUS_LABEL_KEYS = {
  [TRADE_STATUS.OPEN]: 'journal.statusOpen',
  [TRADE_STATUS.CLOSED]: 'journal.statusClosed',
  [TRADE_STATUS.CANCELLED]: 'journal.statusCancelled',
}

export const createEmptyTrade = () => ({
  pair: '',
  direction: DEFAULT_DIRECTION,
  entry_price: 0,
  exit_price: null,
  stop_loss: null,
  take_profit: null,
  lot_size: null,
  profit_loss: null,
  entry_date: todayISO(),
  exit_date: '',
  status: TRADE_STATUS.OPEN,
  notes: '',
})

export const tradeToForm = (trade) => ({
  pair: trade.pair || '',
  direction: trade.direction || DEFAULT_DIRECTION,
  entry_price: trade.entry_price ?? 0,
  exit_price: trade.exit_price ?? null,
  stop_loss: trade.stop_loss ?? null,
  take_profit: trade.take_profit ?? null,
  lot_size: trade.lot_size ?? null,
  profit_loss: trade.profit_loss ?? null,
  entry_date: (trade.entry_date || '').slice(0, 10),
  exit_date: (trade.exit_date || '').slice(0, 10),
  status: trade.status || TRADE_STATUS.OPEN,
  notes: trade.notes || '',
})

const toNumberOrNull = (value) => {
  if (value === '' || value === null || value === undefined) return null
  const number = Number(value)
  return Number.isFinite(number) ? number : null
}

const resolveOutcome = (profitLoss) => {
  if (profitLoss === null) return null
  if (profitLoss > 0) return TRADE_OUTCOME.WIN
  if (profitLoss < 0) return TRADE_OUTCOME.LOSS
  return TRADE_OUTCOME.BREAKEVEN
}

const resolveTradeStatus = ({
  statusTouched,
  selectedStatus,
  originalStatus,
  exitPrice,
  profitLoss,
}) => {
  if (statusTouched) return selectedStatus
  if (originalStatus && originalStatus !== TRADE_STATUS.OPEN) return originalStatus
  return exitPrice !== null || profitLoss !== null ? TRADE_STATUS.CLOSED : TRADE_STATUS.OPEN
}

const resolveDateValue = (formDate, originalValue, isEditing) => {
  if (!formDate) return isEditing ? null : undefined
  if (originalValue && String(originalValue).slice(0, 10) === formDate) return originalValue
  return formDate
}

export const buildTradePayload = ({ form, originalTrade, statusTouched }) => {
  const exitPrice = toNumberOrNull(form.exit_price)
  const profitLoss = toNumberOrNull(form.profit_loss)
  const payload = {
    pair: form.pair,
    direction: form.direction,
    entry_price: form.entry_price,
    exit_price: exitPrice,
    stop_loss: toNumberOrNull(form.stop_loss),
    take_profit: toNumberOrNull(form.take_profit),
    lot_size: toNumberOrNull(form.lot_size),
    profit_loss: profitLoss,
    outcome: resolveOutcome(profitLoss),
    status: resolveTradeStatus({
      statusTouched,
      selectedStatus: form.status,
      originalStatus: originalTrade?.status,
      exitPrice,
      profitLoss,
    }),
    notes: form.notes,
  }
  const isEditing = Boolean(originalTrade)
  const entryDate = resolveDateValue(form.entry_date, originalTrade?.entry_date, isEditing)
  if (entryDate !== undefined) payload.entry_date = entryDate
  const exitDate = resolveDateValue(form.exit_date, originalTrade?.exit_date, isEditing)
  if (exitDate !== undefined) payload.exit_date = exitDate
  return payload
}

export const tradeStatusClass = (status) => STATUS_CLASS[status] || STATUS_CLASS[TRADE_STATUS.OPEN]

export const tradeStatusLabel = (status, t) => {
  const key = STATUS_LABEL_KEYS[status]
  return key ? t(key) : status
}

export const isLongDirection = (direction) => direction === TRADE_DIRECTION.LONG
