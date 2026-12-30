import { ref } from 'vue'
import api from '../api'
import { useI18n } from '../i18n'
import { useToast } from './useToast'
import { TRADE_PAGE_SIZE } from '../utils/trade'

const TRADES_ENDPOINT = '/trades/'

export const useTrades = () => {
  const { t } = useI18n()
  const toast = useToast()
  const trades = ref([])
  const loading = ref(true)
  const loadError = ref(false)
  const hasMore = ref(false)
  const loadingMore = ref(false)

  const fetchTrades = async ({ silent = false } = {}) => {
    if (!silent) {
      loading.value = true
      loadError.value = false
    }
    try {
      const response = await api.get(TRADES_ENDPOINT, {
        params: { skip: 0, limit: TRADE_PAGE_SIZE + 1 },
      })
      const data = response.data || []
      hasMore.value = data.length > TRADE_PAGE_SIZE
      trades.value = data.slice(0, TRADE_PAGE_SIZE)
    } catch {
      if (!silent) loadError.value = true
      else toast.error(t('common.refreshError'))
    } finally {
      if (!silent) loading.value = false
    }
  }

  const loadMore = async () => {
    if (loadingMore.value || !hasMore.value) return
    loadingMore.value = true
    try {
      const response = await api.get(TRADES_ENDPOINT, {
        params: { skip: trades.value.length, limit: TRADE_PAGE_SIZE + 1 },
      })
      const data = response.data || []
      hasMore.value = data.length > TRADE_PAGE_SIZE
      trades.value = [...trades.value, ...data.slice(0, TRADE_PAGE_SIZE)]
    } catch {
      toast.error(t('common.loadError'))
    } finally {
      loadingMore.value = false
    }
  }

  const deleteTrade = (trade) => api.delete(`/trades/${trade.id}`)

  return {
    trades,
    loading,
    loadError,
    hasMore,
    loadingMore,
    fetchTrades,
    loadMore,
    deleteTrade,
  }
}
