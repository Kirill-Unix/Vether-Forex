<template>
  <AppLayout>
    <div class="space-y-4 sm:space-y-6">
      <StatisticsFilters
        :presets="presets"
        :active-preset="activePreset"
        :filters="filters"
        :date-error="dateError"
        :loading="loading"
        :period-label="periodLabel"
        @update:filters="setFilters"
        @apply-preset="applyPreset"
        @apply-month="applyMonth"
        @apply-custom="applyCustom"
      />

      <StatisticsSummary :detailed="detailed" />

      <div v-if="loadError" class="glass-card flex flex-col items-center gap-3 p-10 text-center">
        <p class="text-vether-text-secondary">{{ t('common.loadError') }}</p>
        <button type="button" class="btn-secondary px-4 py-2 text-sm" @click="retry">
          {{ t('common.retry') }}
        </button>
      </div>

      <div v-else-if="loading && isEmpty" class="glass-card flex items-center justify-center gap-2 p-10 text-sm text-vether-text-secondary">
        <svg class="h-4 w-4 animate-spin" viewBox="0 0 24 24" fill="none">
          <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
          <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z"></path>
        </svg>
        {{ t('common.loading') }}
      </div>

      <div v-else-if="isEmpty" class="glass-card">
        <EmptyState :title="isFiltered ? t('stats.emptyPeriod') : t('stats.noTradesYet')">
          <template #icon>
            <svg class="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
            </svg>
          </template>
          <template v-if="!isFiltered" #action>
            <router-link to="/journal" class="btn-primary inline-flex items-center px-5 py-2.5 text-sm">
              {{ t('stats.goToJournal') }}
            </router-link>
          </template>
        </EmptyState>
      </div>

      <template v-else>
        <div class="grid grid-cols-1 gap-4 sm:gap-6 lg:grid-cols-3">
          <EquityCurveCard :detailed="detailed" />
          <DistributionCard :detailed="detailed" />
        </div>

        <div class="grid grid-cols-1 gap-4 sm:gap-6 lg:grid-cols-3">
          <PairPerformanceCard :detailed="detailed" />
          <DirectionCard :detailed="detailed" />
        </div>

        <div class="grid grid-cols-1 gap-4 sm:gap-6 lg:grid-cols-3">
          <PeriodChartCard
            :detailed="detailed"
            :applied-range="appliedRange"
            @apply-bar-filter="applyBarFilter"
          />
          <KeyMetricsCard :detailed="detailed" />
        </div>

        <BestWorstTrades :detailed="detailed" />
      </template>
    </div>
  </AppLayout>
</template>

<script setup>
import { computed, onMounted } from 'vue'
import AppLayout from '../components/layout/AppLayout.vue'
import EmptyState from '../components/common/EmptyState.vue'
import BestWorstTrades from '../components/statistics/BestWorstTrades.vue'
import DirectionCard from '../components/statistics/DirectionCard.vue'
import DistributionCard from '../components/statistics/DistributionCard.vue'
import EquityCurveCard from '../components/statistics/EquityCurveCard.vue'
import KeyMetricsCard from '../components/statistics/KeyMetricsCard.vue'
import PairPerformanceCard from '../components/statistics/PairPerformanceCard.vue'
import PeriodChartCard from '../components/statistics/PeriodChartCard.vue'
import StatisticsFilters from '../components/statistics/StatisticsFilters.vue'
import StatisticsSummary from '../components/statistics/StatisticsSummary.vue'
import { useI18n } from '../i18n'
import { useStatisticsData } from '../composables/useStatisticsData'
import { useStatisticsFilters } from '../composables/useStatisticsFilters'

const { t, locale } = useI18n()
const {
  detailed,
  loading,
  loadError,
  appliedRange,
  filters,
  load,
  retry,
} = useStatisticsData()

const {
  activePreset,
  dateError,
  presets,
  periodLabel,
  applyPreset,
  applyMonth,
  applyCustom,
  applyBarFilter,
} = useStatisticsFilters({ filters, appliedRange, load, t, locale })

const setFilters = (value) => {
  filters.value = value
}

const isFiltered = computed(() => Boolean(appliedRange.value.start || appliedRange.value.end))
const isEmpty = computed(
  () =>
    detailed.value.totalTrades === 0 &&
    detailed.value.openTrades === 0 &&
    detailed.value.cancelledTrades === 0
)

onMounted(() => {
  load()
})
</script>
