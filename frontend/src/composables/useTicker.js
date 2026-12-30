import { onMounted, onUnmounted, ref } from 'vue'

const RATES_URL = 'https://open.er-api.com/v6/latest/USD'
const TICK_INTERVAL_MS = 2200
const FLASH_DURATION_MS = 800
const INITIAL_TICKERS = [
  { symbol: 'EUR/USD', price: 1.0842, change: 0.34, decimals: 4, flash: '' },
  { symbol: 'GBP/USD', price: 1.2671, change: -0.18, decimals: 4, flash: '' },
  { symbol: 'XAU/USD', price: 2642.5, change: 0.92, decimals: 1, flash: '' },
  { symbol: 'USD/JPY', price: 149.83, change: 0.21, decimals: 2, flash: '' },
  { symbol: 'BTC/USDT', price: 96420, change: 1.47, decimals: 0, flash: '' },
  { symbol: 'US30', price: 43215, change: -0.11, decimals: 0, flash: '' },
]

const getVolatility = (symbol) => {
  if (symbol.startsWith('BTC')) return 0.0022
  if (symbol === 'XAU/USD') return 0.0011
  if (symbol === 'US30') return 0.0009
  return 0.0004
}

const getRateForSymbol = (rates, symbol) => {
  if (symbol === 'EUR/USD') return rates.EUR ? 1 / rates.EUR : null
  if (symbol === 'GBP/USD') return rates.GBP ? 1 / rates.GBP : null
  if (symbol === 'USD/JPY') return rates.JPY || null
  return null
}

const fetchUsdRates = async () => {
  try {
    const response = await fetch(RATES_URL)
    if (!response.ok) return null
    const data = await response.json()
    return data?.rates || null
  } catch {
    return null
  }
}

export const useTicker = () => {
  const tickers = ref(INITIAL_TICKERS.map((item) => ({ ...item })))
  const flashTimers = new Set()
  let tickTimer = null

  const formatPrice = (item) =>
    item.price.toLocaleString('en-US', {
      minimumFractionDigits: item.decimals,
      maximumFractionDigits: item.decimals,
    })

  const scheduleFlashReset = (item) => {
    const timerId = setTimeout(() => {
      item.flash = ''
      flashTimers.delete(timerId)
    }, FLASH_DURATION_MS)
    flashTimers.add(timerId)
  }

  const tick = () => {
    tickers.value.forEach((item) => {
      const delta = (Math.random() - 0.5) * 2 * getVolatility(item.symbol)
      const previous = item.price
      const next = previous * (1 + delta)
      item.price = Number(next.toFixed(item.decimals))
      item.change = Number((item.change + delta * 100).toFixed(2))
      if (item.price !== previous) {
        item.flash = item.price > previous ? 'up' : 'down'
        scheduleFlashReset(item)
      }
    })
  }

  const applyRates = (rates) => {
    tickers.value.forEach((item) => {
      const value = getRateForSymbol(rates, item.symbol)
      if (value && Number.isFinite(value)) {
        item.price = Number(value.toFixed(item.decimals))
      }
    })
  }

  const loadRealRates = async () => {
    const rates = await fetchUsdRates()
    if (rates) applyRates(rates)
  }

  onMounted(() => {
    loadRealRates()
    tickTimer = setInterval(tick, TICK_INTERVAL_MS)
  })

  onUnmounted(() => {
    if (tickTimer) clearInterval(tickTimer)
    flashTimers.forEach((timerId) => clearTimeout(timerId))
    flashTimers.clear()
  })

  return { tickers, formatPrice }
}
