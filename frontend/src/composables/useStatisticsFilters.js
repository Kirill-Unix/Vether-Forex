import { computed, ref, watch } from 'vue'
import { monthBounds } from '../utils/format'
import { buildPeriodLabel, getPresetRange, PRESET_KEYS, PRESETS } from '../utils/statistics'

export const useStatisticsFilters = ({ filters, appliedRange, load, t, locale }) => {
  const activePreset = ref(PRESET_KEYS.ALL)
  const dateError = ref('')

  watch(
    () => [filters.value.from, filters.value.to],
    () => {
      dateError.value = ''
    }
  )

  const periodLabel = computed(() =>
    buildPeriodLabel(appliedRange.value, locale.value, t)
  )

  const applyRange = (start, end, presetKey) => {
    activePreset.value = presetKey
    dateError.value = ''
    load(start, end)
  }

  const applyPreset = (key) => {
    const range = getPresetRange(key)
    if (!range) {
      applyRange(null, null, key)
      return
    }
    applyRange(range.start, range.end, key)
  }

  const applyMonth = () => {
    if (!filters.value.month) return
    const bounds = monthBounds(filters.value.month)
    applyRange(bounds.start, bounds.end, PRESET_KEYS.CUSTOM)
  }

  const applyCustom = () => {
    const start = filters.value.from || null
    const end = filters.value.to || null
    if (start && end && start > end) {
      dateError.value = t('stats.dateRangeError')
      return
    }
    applyRange(start, end, PRESET_KEYS.CUSTOM)
  }

  const applyBarFilter = (row) => {
    applyRange(row.filterStart, row.filterEnd, PRESET_KEYS.CUSTOM)
  }

  return {
    activePreset,
    dateError,
    presets: PRESETS,
    periodLabel,
    applyPreset,
    applyMonth,
    applyCustom,
    applyBarFilter,
  }
}
