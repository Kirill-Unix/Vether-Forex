<template>
  <div class="glass-card p-4 sm:p-6 lg:col-span-2">
    <div class="mb-4 flex flex-wrap items-center justify-between gap-2">
      <div>
        <h3 class="text-lg font-semibold">{{ t('stats.equityCurve') }}</h3>
        <p class="mt-0.5 text-[11px] text-vether-text-secondary">{{ t('stats.chartHint') }}</p>
      </div>
      <span
        class="font-mono text-sm font-semibold"
        :class="detailed.totalProfit >= 0 ? 'text-vether-success' : 'text-vether-danger'"
      >
        {{ formatMoney(detailed.totalProfit, true) }}
      </span>
    </div>

    <div v-if="equityChart">
      <svg :viewBox="`0 0 ${equityChart.width} ${equityChart.height}`" class="h-44 w-full select-none sm:h-56">
        <defs>
          <linearGradient id="equityFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#a29bfe" stop-opacity="0.35" />
            <stop offset="100%" stop-color="#a29bfe" stop-opacity="0" />
          </linearGradient>
        </defs>
        <line
          :x1="equityChart.left"
          :x2="equityChart.width - equityChart.right"
          :y1="equityChart.zeroY"
          :y2="equityChart.zeroY"
          stroke="rgba(255,255,255,0.14)"
          stroke-dasharray="4 5"
        />
        <path :d="equityChart.area" fill="url(#equityFill)" />
        <polyline
          :points="equityChart.line"
          fill="none"
          stroke="#a29bfe"
          stroke-width="2.5"
          stroke-linecap="round"
          stroke-linejoin="round"
        />
        <line
          v-if="selectedPoint"
          :x1="selectedPoint.x"
          :x2="selectedPoint.x"
          :y1="equityChart.top"
          :y2="equityChart.height - equityChart.bottom"
          stroke="rgba(162,155,254,0.45)"
          stroke-dasharray="3 4"
        />
        <g v-for="(point, index) in equityChart.points" :key="index">
          <circle
            v-if="point.trade"
            :cx="point.x"
            :cy="point.y"
            :r="selectedIndex === index ? 5.5 : 3"
            :fill="selectedIndex === index ? '#ffffff' : '#a29bfe'"
            :stroke="selectedIndex === index ? '#a29bfe' : 'none'"
            :stroke-width="selectedIndex === index ? 2.5 : 0"
            class="transition-all duration-150"
          />
          <circle
            v-if="point.trade"
            :cx="point.x"
            :cy="point.y"
            r="12"
            fill="transparent"
            class="cursor-pointer"
            @mouseenter="selectedIndex = index"
            @click="selectedIndex = index"
          />
        </g>
      </svg>
      <div class="mt-2 flex justify-between font-mono text-[11px] text-vether-text-secondary">
        <span>{{ formatDate(equityChart.firstDate) }}</span>
        <span>{{ formatDate(equityChart.lastDate) }}</span>
      </div>

      <div v-if="selectedTrade" class="mt-4 rounded-xl border border-vether-border/60 bg-vether-surface/40 p-4">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <div class="flex flex-wrap items-center gap-2.5">
            <span class="font-mono text-sm font-semibold">{{ selectedTrade.pair }}</span>
            <span :class="selectedTrade.direction === 'LONG' ? 'badge-success' : 'badge-danger'">
              {{ selectedTrade.direction }}
            </span>
            <span class="text-xs text-vether-text-secondary">{{ formatFullDate(selectedTrade.date) }}</span>
          </div>
          <div class="text-right">
            <p
              class="font-mono text-sm font-semibold"
              :class="selectedTrade.profitLoss >= 0 ? 'text-vether-success' : 'text-vether-danger'"
            >
              {{ formatMoney(selectedTrade.profitLoss, true) }}
            </p>
            <p class="text-[11px] text-vether-text-secondary">
              {{ t('stats.cumulative') }}: {{ formatMoney(selectedTrade.cumulative, true) }}
            </p>
          </div>
        </div>
        <div class="mt-3 grid grid-cols-2 gap-3 text-xs sm:grid-cols-4">
          <div>
            <span class="text-vether-text-secondary">{{ t('stats.entryPrice') }}:</span>
            <span class="font-mono">{{ selectedTrade.entryPrice ?? '—' }}</span>
          </div>
          <div>
            <span class="text-vether-text-secondary">{{ t('stats.exitPrice') }}:</span>
            <span class="font-mono">{{ selectedTrade.exitPrice ?? '—' }}</span>
          </div>
          <div>
            <span class="text-vether-text-secondary">{{ t('stats.lot') }}:</span>
            <span class="font-mono">{{ selectedTrade.lotSize ?? '—' }}</span>
          </div>
          <div>
            <span class="text-vether-text-secondary">{{ t('stats.rr') }}:</span>
            <span class="font-mono">
              {{ formatRatio(selectedTrade.rrRatio) }}
            </span>
          </div>
        </div>
        <p v-if="selectedTrade.notes" class="mt-3 text-xs text-vether-text-secondary">{{ selectedTrade.notes }}</p>
      </div>
    </div>
    <p v-else class="py-8 text-center text-sm text-vether-text-secondary">
      {{ t('stats.noClosedTrades') }}
    </p>
  </div>
</template>

<script setup>
import { computed, ref, watch } from 'vue'
import { useI18n } from '../../i18n'
import { formatDateOnly, formatMoney } from '../../utils/format'
import { buildEquityChart } from '../../utils/statistics'

const props = defineProps({
  detailed: {
    type: Object,
    required: true,
  },
})

const { t, locale } = useI18n()
const selectedIndex = ref(null)

const equityChart = computed(() => buildEquityChart(props.detailed.equityCurve))

watch(
  () => props.detailed.equityCurve,
  (curve) => {
    selectedIndex.value = curve.length ? curve.length : null
  },
  { immediate: true }
)

const selectedPoint = computed(() => {
  const chart = equityChart.value
  if (!chart || selectedIndex.value === null) return null
  return chart.points[selectedIndex.value] || null
})

const selectedTrade = computed(() => {
  const point = selectedPoint.value
  if (!point || !point.trade) return null
  return {
    ...point.trade,
    cumulative: point.value,
    date: point.date,
  }
})

const formatFullDate = (value) =>
  formatDateOnly(value, locale.value, { day: 'numeric', month: 'short', year: 'numeric' })
const formatDate = (value) => formatDateOnly(value, locale.value)
const formatRatio = (ratio) =>
  ratio !== null && ratio !== undefined ? `1:${Number(ratio).toFixed(2)}` : '—'
</script>
