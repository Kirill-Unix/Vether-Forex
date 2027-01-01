import { addDaysISO, formatDateOnly, formatMonth, monthBounds, toISODate, toMonthKey } from './format'

export const PRESET_KEYS = {
  ALL: 'all',
  THIS_MONTH: 'thisMonth',
  LAST_MONTH: 'lastMonth',
  LAST_30: 'last30',
  LAST_7: 'last7',
  CUSTOM: 'custom',
}

export const PRESETS = [
  { key: PRESET_KEYS.ALL, labelKey: 'stats.presetAll' },
  { key: PRESET_KEYS.THIS_MONTH, labelKey: 'stats.presetThisMonth' },
  { key: PRESET_KEYS.LAST_MONTH, labelKey: 'stats.presetLastMonth' },
  { key: PRESET_KEYS.LAST_30, labelKey: 'stats.presetLast30' },
  { key: PRESET_KEYS.LAST_7, labelKey: 'stats.presetLast7' },
]

const DONUT_RADIUS = 48
const DONUT_STROKE_WIDTH = 13
const DONUT_COLORS = {
  win: '#0ecb81',
  loss: '#f6465d',
  breakeven: '#f0b90b',
}

const EQUITY_LAYOUT = {
  width: 640,
  height: 240,
  left: 16,
  right: 16,
  top: 18,
  bottom: 18,
  paddingRatio: 0.1,
}

const PERIOD_BAR_SCALE = 40
const PAIR_BAR_SCALE = 50

const createEmptyDirection = () => ({
  total: 0,
  wins: 0,
  losses: 0,
  winRate: 0,
  profit: 0,
})

export const createEmptyDetailed = () => ({
  totalTrades: 0,
  winningTrades: 0,
  losingTrades: 0,
  winRate: 0,
  totalProfit: 0,
  avgProfit: 0,
  avgRR: '0:0',
  period: { start: null, end: null },
  breakevenTrades: 0,
  openTrades: 0,
  cancelledTrades: 0,
  bestTrade: null,
  worstTrade: null,
  avgWin: 0,
  avgLoss: 0,
  profitFactor: null,
  grossProfit: 0,
  grossLoss: 0,
  long: createEmptyDirection(),
  short: createEmptyDirection(),
  byPair: [],
  equityCurve: [],
  byMonth: [],
  byDay: [],
})

export const normalizeDetailed = (raw, start, end) => ({
  ...createEmptyDetailed(),
  ...raw,
  period: raw.period && typeof raw.period === 'object' ? raw.period : { start, end },
  long: { ...createEmptyDirection(), ...(raw.long || {}) },
  short: { ...createEmptyDirection(), ...(raw.short || {}) },
  byPair: Array.isArray(raw.byPair) ? raw.byPair : [],
  equityCurve: Array.isArray(raw.equityCurve) ? raw.equityCurve : [],
  byMonth: Array.isArray(raw.byMonth) ? raw.byMonth : [],
  byDay: Array.isArray(raw.byDay) ? raw.byDay : [],
})

export const resolveRange = (detailed, start, end) => ({
  start: detailed.period.start || start || null,
  end: detailed.period.end || end || null,
})

const isMonthEnd = (value) => monthBounds(value.slice(0, 7)).end === value

export const resolveMonthFilter = (range) => {
  const sameMonth =
    range.start && range.end && range.start.slice(0, 7) === range.end.slice(0, 7)
  const startsFirst = range.start && range.start.slice(8, 10) === '01'
  return sameMonth && startsFirst && isMonthEnd(range.end) ? range.start.slice(0, 7) : ''
}

export const getPresetRange = (key, now = new Date()) => {
  if (key === PRESET_KEYS.THIS_MONTH) return monthBounds(toMonthKey(now))
  if (key === PRESET_KEYS.LAST_MONTH) {
    return monthBounds(toMonthKey(new Date(now.getFullYear(), now.getMonth() - 1, 1)))
  }
  if (key === PRESET_KEYS.LAST_30) return { start: addDaysISO(now, -29), end: toISODate(now) }
  if (key === PRESET_KEYS.LAST_7) return { start: addDaysISO(now, -6), end: toISODate(now) }
  return null
}

export const buildPeriodLabel = (range, locale, t) => {
  const formatFullDate = (value) =>
    formatDateOnly(value, locale, { day: 'numeric', month: 'short', year: 'numeric' })
  if (!range.start && !range.end) return t('stats.allPeriod')
  if (range.start && range.end) {
    return `${formatFullDate(range.start)} — ${formatFullDate(range.end)}`
  }
  if (range.start) return `${t('stats.from')} ${formatFullDate(range.start)}`
  return `${t('stats.to')} ${formatFullDate(range.end)}`
}

export const buildDonut = (detailed) => {
  const segments = []
  const values = [
    [detailed.winningTrades, DONUT_COLORS.win],
    [detailed.losingTrades, DONUT_COLORS.loss],
    [detailed.breakevenTrades, DONUT_COLORS.breakeven],
  ]
  const total = values.reduce((sum, [value]) => sum + value, 0)
  const circumference = 2 * Math.PI * DONUT_RADIUS
  let offset = 0
  values.forEach(([value, color]) => {
    if (!total || value <= 0) return
    const length = (value / total) * circumference
    segments.push({
      color,
      dasharray: `${length} ${circumference - length}`,
      dashoffset: -offset,
    })
    offset += length
  })
  return { r: DONUT_RADIUS, segments, strokeWidth: DONUT_STROKE_WIDTH }
}

export const calculatePairMax = (pairs) =>
  Math.max(1, ...pairs.map((row) => Math.abs(row.profit)))

export const calculatePairBarWidth = (profit, max) => {
  if (!profit) return 0
  return Math.max((Math.abs(profit) / max) * PAIR_BAR_SCALE, 1.5)
}

const buildDayRows = (byDay, locale) =>
  byDay.map((day) => ({
    key: day.date,
    label: formatDateOnly(day.date, locale, { day: 'numeric', month: 'short' }),
    trades: day.trades,
    winRate: day.winRate,
    profit: day.profit,
    filterStart: day.date,
    filterEnd: day.date,
  }))

const buildMonthRows = (byMonth, locale) =>
  byMonth.map((month) => {
    const bounds = monthBounds(month.month)
    return {
      key: month.month,
      label: formatMonth(month.month, locale),
      trades: month.trades,
      winRate: month.winRate,
      profit: month.profit,
      filterStart: bounds.start,
      filterEnd: bounds.end,
    }
  })

export const buildPeriodChart = (detailed, appliedRange, locale, t) => {
  const sameMonth =
    appliedRange.start &&
    appliedRange.end &&
    appliedRange.start.slice(0, 7) === appliedRange.end.slice(0, 7) &&
    detailed.byDay.length > 1
  if (sameMonth) {
    return { title: t('stats.byDay'), rows: buildDayRows(detailed.byDay, locale) }
  }
  return { title: t('stats.byMonth'), rows: buildMonthRows(detailed.byMonth, locale) }
}

export const calculatePeriodMax = (rows) =>
  Math.max(1, ...rows.map((row) => Math.abs(row.profit)))

export const calculatePeriodBarHeight = (value, max) => {
  if (!value) return 0
  return Math.max((Math.abs(value) / max) * PERIOD_BAR_SCALE, 2)
}

export const calculatePeriodChartWidth = (rows) => Math.max(rows.length * 56, 280)

const buildEquityScales = (pointCount, paddedMin, paddedMax) => {
  const { width, height, left, right, top, bottom } = EQUITY_LAYOUT
  const innerWidth = width - left - right
  const innerHeight = height - top - bottom
  return {
    xAt: (index) => left + (index / (pointCount - 1)) * innerWidth,
    yAt: (value) =>
      top + (1 - (value - paddedMin) / (paddedMax - paddedMin)) * innerHeight,
  }
}

const buildEquityPath = (coords) => {
  const bottomY = (EQUITY_LAYOUT.height - EQUITY_LAYOUT.bottom).toFixed(1)
  const line = coords.map((point) => `${point.x.toFixed(1)},${point.y.toFixed(1)}`).join(' ')
  const area =
    `M ${coords[0].x.toFixed(1)},${bottomY} ` +
    coords.map((point) => `L ${point.x.toFixed(1)},${point.y.toFixed(1)}`).join(' ') +
    ` L ${coords[coords.length - 1].x.toFixed(1)},${bottomY} Z`
  return { line, area }
}

export const buildEquityChart = (curve) => {
  if (!curve.length) return null
  const points = [
    { value: 0, date: null, trade: null },
    ...curve.map((item) => ({ value: item.value, date: item.date, trade: item })),
  ]
  const values = points.map((point) => point.value)
  const min = Math.min(...values, 0)
  let max = Math.max(...values, 0)
  if (min === max) max = min + 1
  const span = max - min
  const paddedMin = min - span * EQUITY_LAYOUT.paddingRatio
  const paddedMax = max + span * EQUITY_LAYOUT.paddingRatio
  const { xAt, yAt } = buildEquityScales(points.length, paddedMin, paddedMax)
  const coords = points.map((point, index) => ({
    x: xAt(index),
    y: yAt(point.value),
    value: point.value,
    date: point.date,
    trade: point.trade,
  }))
  const { line, area } = buildEquityPath(coords)
  const dated = curve.filter((item) => item.date)
  return {
    ...EQUITY_LAYOUT,
    zeroY: yAt(0),
    line,
    area,
    points: coords,
    firstDate: dated.length ? dated[0].date : null,
    lastDate: dated.length ? dated[dated.length - 1].date : null,
  }
}
