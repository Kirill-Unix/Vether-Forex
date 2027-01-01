import { ref } from 'vue'
import api from '../api'
import {
  createEmptyDetailed,
  normalizeDetailed,
  resolveMonthFilter,
  resolveRange,
} from '../utils/statistics'

const STATS_ENDPOINT = '/trades/stats/detailed'

const buildParams = (start, end) => {
  const params = {}
  if (start) params.start_date = start
  if (end) params.end_date = end
  return params
}

export const useStatisticsData = () => {
  const detailed = ref(createEmptyDetailed())
  const loading = ref(false)
  const loadError = ref(false)
  const appliedRange = ref({ start: null, end: null })
  const requestedRange = ref({ start: null, end: null })
  const filters = ref({ month: '', from: '', to: '' })
  let requestSeq = 0

  const applyResponse = (raw, start, end) => {
    const merged = normalizeDetailed(raw, start, end)
    const range = resolveRange(merged, start, end)
    detailed.value = merged
    appliedRange.value = range
    filters.value = {
      month: resolveMonthFilter(range),
      from: range.start || '',
      to: range.end || '',
    }
  }

  const load = async (start = null, end = null) => {
    const seq = ++requestSeq
    requestedRange.value = { start, end }
    loading.value = true
    loadError.value = false
    try {
      const response = await api.get(STATS_ENDPOINT, { params: buildParams(start, end) })
      if (seq !== requestSeq) return
      applyResponse(response.data || {}, start, end)
    } catch {
      if (seq !== requestSeq) return
      detailed.value = createEmptyDetailed()
      loadError.value = true
    } finally {
      if (seq === requestSeq) loading.value = false
    }
  }

  const retry = () => load(requestedRange.value.start, requestedRange.value.end)

  return {
    detailed,
    loading,
    loadError,
    appliedRange,
    filters,
    load,
    retry,
  }
}
