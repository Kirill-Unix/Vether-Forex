<template>
  <AppLayout>
    <div class="space-y-6">
      <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard
          :title="t('dashboard.totalTrades')"
          :value="detailed.totalTrades"
          icon="chart"
          color="primary"
        />
        <StatCard
          :title="t('dashboard.winRate')"
          :value="`${detailed.winRate}%`"
          icon="trophy"
          color="success"
        />
        <StatCard
          :title="t('dashboard.totalPnl')"
          :value="formatMoney(detailed.totalProfit)"
          icon="dollar"
          :color="detailed.totalProfit >= 0 ? 'success' : 'danger'"
        />
        <StatCard
          :title="t('dashboard.avgRr')"
          :value="detailed.avgRR"
          icon="target"
          color="warning"
        />
      </div>

      <div class="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div class="glass-card p-4">
          <p class="text-xs uppercase tracking-wider text-vether-text-secondary">{{ t('stats.winningTrades') }}</p>
          <p class="mt-1 text-2xl font-bold text-vether-success">{{ detailed.winningTrades }}</p>
        </div>
        <div class="glass-card p-4">
          <p class="text-xs uppercase tracking-wider text-vether-text-secondary">{{ t('stats.losingTrades') }}</p>
          <p class="mt-1 text-2xl font-bold text-vether-danger">{{ detailed.losingTrades }}</p>
        </div>
        <div class="glass-card p-4">
          <p class="text-xs uppercase tracking-wider text-vether-text-secondary">{{ t('stats.breakevenTrades') }}</p>
          <p class="mt-1 text-2xl font-bold text-vether-warning">{{ detailed.breakevenTrades }}</p>
        </div>
        <div class="glass-card p-4">
          <p class="text-xs uppercase tracking-wider text-vether-text-secondary">{{ t('stats.openTrades') }}</p>
          <p class="mt-1 text-2xl font-bold text-vether-primary-light">{{ detailed.openTrades }}</p>
        </div>
      </div>

      <div v-if="isEmpty" class="glass-card p-10 text-center">
        <p class="text-vether-text-secondary">{{ t('stats.noTradesYet') }}</p>
        <router-link to="/journal" class="btn-primary mt-4 inline-flex">{{ t('stats.goToJournal') }}</router-link>
      </div>

      <template v-else>
        <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div class="glass-card p-6 lg:col-span-2">
            <div class="mb-4 flex items-center justify-between">
              <h3 class="text-lg font-semibold">{{ t('stats.equityCurve') }}</h3>
              <span
                class="font-mono text-sm font-semibold"
                :class="detailed.totalProfit >= 0 ? 'text-vether-success' : 'text-vether-danger'"
              >
                {{ formatMoney(detailed.totalProfit, true) }}
              </span>
            </div>

            <div v-if="equityChart">
              <svg :viewBox="`0 0 ${equityChart.width} ${equityChart.height}`" class="h-56 w-full">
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
                <circle
                  v-for="(point, index) in equityChart.points"
                  :key="index"
                  :cx="point.x"
                  :cy="point.y"
                  :r="index === equityChart.points.length - 1 ? 4.5 : 2.5"
                  :fill="index === equityChart.points.length - 1 ? '#ffffff' : '#a29bfe'"
                />
              </svg>
              <div class="mt-2 flex justify-between font-mono text-[11px] text-vether-text-secondary">
                <span>{{ formatDate(equityChart.firstDate) }}</span>
                <span>{{ formatDate(equityChart.lastDate) }}</span>
              </div>
            </div>
            <p v-else class="py-8 text-center text-sm text-vether-text-secondary">
              {{ t('stats.noClosedTrades') }}
            </p>
          </div>

          <div class="glass-card p-6">
            <h3 class="mb-4 text-lg font-semibold">{{ t('stats.distribution') }}</h3>
            <div class="flex flex-col items-center">
              <div class="relative h-44 w-44">
                <svg viewBox="0 0 120 120" class="h-full w-full -rotate-90">
                  <circle cx="60" cy="60" :r="donut.r" fill="none" stroke="rgba(255,255,255,0.07)" stroke-width="13" />
                  <circle
                    v-for="(seg, index) in donut.segments"
                    :key="index"
                    cx="60"
                    cy="60"
                    :r="donut.r"
                    fill="none"
                    :stroke="seg.color"
                    stroke-width="13"
                    :stroke-dasharray="seg.dasharray"
                    :stroke-dashoffset="seg.dashoffset"
                  />
                </svg>
                <div class="absolute inset-0 flex flex-col items-center justify-center">
                  <span class="text-2xl font-bold">{{ detailed.winRate }}%</span>
                  <span class="text-[10px] uppercase tracking-wider text-vether-text-secondary">{{ t('stats.winRate') }}</span>
                </div>
              </div>
              <div class="mt-5 flex flex-wrap justify-center gap-x-4 gap-y-2 text-xs">
                <span class="flex items-center gap-1.5">
                  <span class="h-2 w-2 rounded-full bg-vether-success"></span>
                  {{ t('stats.winningTrades') }}: {{ detailed.winningTrades }}
                </span>
                <span class="flex items-center gap-1.5">
                  <span class="h-2 w-2 rounded-full bg-vether-danger"></span>
                  {{ t('stats.losingTrades') }}: {{ detailed.losingTrades }}
                </span>
                <span class="flex items-center gap-1.5">
                  <span class="h-2 w-2 rounded-full bg-vether-warning"></span>
                  {{ t('stats.breakevenTrades') }}: {{ detailed.breakevenTrades }}
                </span>
              </div>
            </div>
          </div>
        </div>

        <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div class="glass-card p-6 lg:col-span-2">
            <h3 class="mb-5 text-lg font-semibold">{{ t('stats.byPair') }}</h3>
            <div v-if="detailed.byPair.length" class="space-y-4">
              <div
                v-for="row in detailed.byPair"
                :key="row.pair"
                class="grid grid-cols-[5rem_1fr_5.5rem] items-center gap-3"
              >
                <div class="min-w-0">
                  <p class="truncate font-mono text-xs font-semibold">{{ row.pair }}</p>
                  <p class="text-[10px] text-vether-text-secondary">{{ row.total }} · {{ row.winRate }}%</p>
                </div>
                <div class="relative h-7 overflow-hidden rounded-lg bg-vether-surface/60">
                  <div class="absolute inset-y-0 left-1/2 w-px bg-vether-border"></div>
                  <div
                    v-if="row.profit > 0"
                    class="absolute bottom-1 left-1/2 top-1 rounded-r-md bg-gradient-to-r from-vether-success/50 to-vether-success"
                    :style="{ width: `${pairBarWidth(row)}%` }"
                  ></div>
                  <div
                    v-else-if="row.profit < 0"
                    class="absolute bottom-1 right-1/2 top-1 rounded-l-md bg-gradient-to-l from-vether-danger/50 to-vether-danger"
                    :style="{ width: `${pairBarWidth(row)}%` }"
                  ></div>
                </div>
                <span
                  class="text-right font-mono text-xs font-semibold"
                  :class="row.profit >= 0 ? 'text-vether-success' : 'text-vether-danger'"
                >
                  {{ formatMoney(row.profit, true) }}
                </span>
              </div>
            </div>
            <p v-else class="text-sm text-vether-text-secondary">{{ t('stats.noData') }}</p>
          </div>

          <div class="glass-card p-6">
            <h3 class="mb-4 text-lg font-semibold">{{ t('stats.byDirection') }}</h3>
            <div class="space-y-6">
              <div v-for="dir in directions" :key="dir.key">
                <div class="mb-2 flex items-center justify-between">
                  <span :class="dir.key === 'long' ? 'badge-success' : 'badge-danger'">{{ t(dir.labelKey) }}</span>
                  <span class="text-xs text-vether-text-secondary">{{ dir.total }} {{ t('stats.trades').toLowerCase() }}</span>
                </div>
                <div class="mb-2 flex items-end justify-between">
                  <span class="font-mono text-sm font-semibold">{{ dir.winRate }}%</span>
                  <span
                    class="font-mono text-sm font-semibold"
                    :class="dir.profit >= 0 ? 'text-vether-success' : 'text-vether-danger'"
                  >
                    {{ formatMoney(dir.profit, true) }}
                  </span>
                </div>
                <div class="h-2 overflow-hidden rounded-full bg-vether-surface">
                  <div
                    class="h-full rounded-full transition-all duration-500"
                    :class="dir.key === 'long' ? 'bg-vether-success' : 'bg-vether-danger'"
                    :style="{ width: `${dir.winRate}%` }"
                  ></div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div class="glass-card p-6 lg:col-span-2">
            <h3 class="mb-5 text-lg font-semibold">{{ t('stats.byMonth') }}</h3>
            <div v-if="detailed.byMonth.length">
              <div class="relative flex h-52 items-stretch gap-6 px-2">
                <div class="pointer-events-none absolute inset-x-0 top-1/2 h-px bg-vether-border/70"></div>
                <div v-for="month in detailed.byMonth" :key="month.month" class="relative flex-1">
                  <div
                    v-if="month.profit >= 0"
                    class="absolute bottom-1/2 left-1/2 w-12 max-w-[70%] -translate-x-1/2 rounded-t-lg bg-gradient-to-t from-vether-success/30 to-vether-success"
                    :style="{ height: `${monthBarHeight(month.profit)}%` }"
                  >
                    <span class="absolute -top-5 left-1/2 -translate-x-1/2 whitespace-nowrap font-mono text-[10px] font-semibold text-vether-success">
                      {{ formatMoney(month.profit, true) }}
                    </span>
                  </div>
                  <div
                    v-else
                    class="absolute left-1/2 top-1/2 w-12 max-w-[70%] -translate-x-1/2 rounded-b-lg bg-gradient-to-b from-vether-danger/30 to-vether-danger"
                    :style="{ height: `${monthBarHeight(month.profit)}%` }"
                  >
                    <span class="absolute -bottom-5 left-1/2 -translate-x-1/2 whitespace-nowrap font-mono text-[10px] font-semibold text-vether-danger">
                      {{ formatMoney(month.profit, true) }}
                    </span>
                  </div>
                </div>
              </div>
              <div class="mt-3 flex gap-6 px-2">
                <div v-for="month in detailed.byMonth" :key="month.month" class="flex-1 text-center">
                  <p class="text-xs font-medium">{{ formatMonth(month.month) }}</p>
                  <p class="mt-0.5 text-[10px] text-vether-text-secondary">{{ month.trades }} · {{ month.winRate }}%</p>
                </div>
              </div>
            </div>
            <p v-else class="text-sm text-vether-text-secondary">{{ t('stats.noData') }}</p>
          </div>

          <div class="glass-card p-6">
            <h3 class="mb-4 text-lg font-semibold">{{ t('stats.keyMetrics') }}</h3>
            <dl class="space-y-3 text-sm">
              <div class="flex items-center justify-between">
                <dt class="text-vether-text-secondary">{{ t('stats.avgWin') }}</dt>
                <dd class="font-mono font-semibold text-vether-success">{{ formatMoney(detailed.avgWin, true) }}</dd>
              </div>
              <div class="flex items-center justify-between">
                <dt class="text-vether-text-secondary">{{ t('stats.avgLoss') }}</dt>
                <dd class="font-mono font-semibold text-vether-danger">{{ formatMoney(detailed.avgLoss) }}</dd>
              </div>
              <div class="flex items-center justify-between">
                <dt class="text-vether-text-secondary">{{ t('stats.profitFactor') }}</dt>
                <dd class="font-mono font-semibold">
                  {{ detailed.profitFactor === null ? '—' : detailed.profitFactor.toFixed(2) }}
                </dd>
              </div>
              <div class="flex items-center justify-between">
                <dt class="text-vether-text-secondary">{{ t('stats.grossProfit') }}</dt>
                <dd class="font-mono font-semibold text-vether-success">{{ formatMoney(detailed.grossProfit, true) }}</dd>
              </div>
              <div class="flex items-center justify-between">
                <dt class="text-vether-text-secondary">{{ t('stats.grossLoss') }}</dt>
                <dd class="font-mono font-semibold text-vether-danger">-{{ formatMoney(detailed.grossLoss) }}</dd>
              </div>
            </dl>
          </div>
        </div>

        <div class="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div class="glass-card p-5">
            <p class="mb-3 text-xs uppercase tracking-wider text-vether-text-secondary">{{ t('stats.bestTrade') }}</p>
            <div v-if="detailed.bestTrade" class="flex items-center justify-between">
              <div class="flex items-center gap-3">
                <span class="flex h-10 w-10 items-center justify-center rounded-xl bg-vether-success/15 text-vether-success">
                  <svg class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
                  </svg>
                </span>
                <div>
                  <p class="font-semibold">{{ detailed.bestTrade.pair }}</p>
                  <p class="text-xs text-vether-text-secondary">{{ detailed.bestTrade.direction }}</p>
                </div>
              </div>
              <span class="font-mono text-lg font-bold text-vether-success">
                {{ formatMoney(detailed.bestTrade.profitLoss, true) }}
              </span>
            </div>
            <p v-else class="text-sm text-vether-text-secondary">{{ t('stats.noClosedTrades') }}</p>
          </div>

          <div class="glass-card p-5">
            <p class="mb-3 text-xs uppercase tracking-wider text-vether-text-secondary">{{ t('stats.worstTrade') }}</p>
            <div v-if="detailed.worstTrade" class="flex items-center justify-between">
              <div class="flex items-center gap-3">
                <span class="flex h-10 w-10 items-center justify-center rounded-xl bg-vether-danger/15 text-vether-danger">
                  <svg class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 17h8m0 0v-8m0 8l-8-8-4 4-6-6" />
                  </svg>
                </span>
                <div>
                  <p class="font-semibold">{{ detailed.worstTrade.pair }}</p>
                  <p class="text-xs text-vether-text-secondary">{{ detailed.worstTrade.direction }}</p>
                </div>
              </div>
              <span class="font-mono text-lg font-bold text-vether-danger">
                {{ formatMoney(detailed.worstTrade.profitLoss, true) }}
              </span>
            </div>
            <p v-else class="text-sm text-vether-text-secondary">{{ t('stats.noClosedTrades') }}</p>
          </div>
        </div>
      </template>
    </div>
  </AppLayout>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import AppLayout from '../components/layout/AppLayout.vue'
import StatCard from '../components/dashboard/StatCard.vue'
import api from '../api'
import { useI18n } from '../i18n'

const { t, locale } = useI18n()

const emptyDirection = () => ({ total: 0, wins: 0, losses: 0, winRate: 0, profit: 0 })

const emptyDetailed = () => ({
  totalTrades: 0,
  winningTrades: 0,
  losingTrades: 0,
  winRate: 0,
  totalProfit: 0,
  avgProfit: 0,
  avgRR: '0:0',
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
  long: emptyDirection(),
  short: emptyDirection(),
  byPair: [],
  equityCurve: [],
  byMonth: [],
})

const detailed = ref(emptyDetailed())

const isEmpty = computed(
  () =>
    detailed.value.totalTrades === 0 &&
    detailed.value.openTrades === 0 &&
    detailed.value.cancelledTrades === 0
)

const directions = computed(() => [
  { key: 'long', labelKey: 'stats.long', ...detailed.value.long },
  { key: 'short', labelKey: 'stats.short', ...detailed.value.short },
])

const donut = computed(() => {
  const wins = detailed.value.winningTrades
  const losses = detailed.value.losingTrades
  const breakeven = detailed.value.breakevenTrades
  const total = wins + losses + breakeven
  const r = 48
  const circumference = 2 * Math.PI * r
  let offset = 0
  const segments = []
  const add = (value, color) => {
    if (!total || value <= 0) return
    const length = (value / total) * circumference
    segments.push({
      color,
      dasharray: `${length} ${circumference - length}`,
      dashoffset: -offset,
    })
    offset += length
  }
  add(wins, '#0ecb81')
  add(losses, '#f6465d')
  add(breakeven, '#f0b90b')
  return { r, segments }
})

const byPairMax = computed(() =>
  Math.max(1, ...detailed.value.byPair.map((row) => Math.abs(row.profit)))
)

const byMonthMax = computed(() =>
  Math.max(1, ...detailed.value.byMonth.map((row) => Math.abs(row.profit)))
)

const pairBarWidth = (row) => {
  if (!row.profit) return 0
  return Math.max((Math.abs(row.profit) / byPairMax.value) * 50, 1.5)
}

const monthBarHeight = (value) => {
  if (!value) return 0
  return Math.max((Math.abs(value) / byMonthMax.value) * 40, 2)
}

const equityChart = computed(() => {
  const curve = detailed.value.equityCurve
  if (!curve.length) return null

  const points = [{ value: 0, date: null }, ...curve]
  const values = points.map((p) => p.value)
  let min = Math.min(...values, 0)
  let max = Math.max(...values, 0)
  if (min === max) max = min + 1

  const span = max - min
  const paddedMin = min - span * 0.1
  const paddedMax = max + span * 0.1
  const width = 640
  const height = 240
  const left = 16
  const right = 16
  const top = 18
  const bottom = 18
  const innerW = width - left - right
  const innerH = height - top - bottom

  const xAt = (i) => left + (i / (points.length - 1)) * innerW
  const yAt = (v) => top + (1 - (v - paddedMin) / (paddedMax - paddedMin)) * innerH

  const coords = points.map((p, i) => ({
    x: xAt(i),
    y: yAt(p.value),
    value: p.value,
    date: p.date,
  }))

  const line = coords.map((c) => `${c.x.toFixed(1)},${c.y.toFixed(1)}`).join(' ')
  const area =
    `M ${coords[0].x.toFixed(1)},${(height - bottom).toFixed(1)} ` +
    coords.map((c) => `L ${c.x.toFixed(1)},${c.y.toFixed(1)}`).join(' ') +
    ` L ${coords[coords.length - 1].x.toFixed(1)},${(height - bottom).toFixed(1)} Z`

  const dated = curve.filter((p) => p.date)
  return {
    width,
    height,
    left,
    right,
    zeroY: yAt(0),
    line,
    area,
    points: coords,
    firstDate: dated.length ? dated[0].date : null,
    lastDate: dated.length ? dated[dated.length - 1].date : null,
  }
})

const dateLocale = computed(() => (locale.value === 'ru' ? 'ru-RU' : 'en-US'))

const formatMoney = (value, signed = false) => {
  const num = Number(value) || 0
  const abs = Math.abs(num).toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 2 })
  if (num < 0) return `-$${abs}`
  return signed ? `+$${abs}` : `$${abs}`
}

const formatDate = (dateStr) => {
  if (!dateStr) return ''
  return new Date(dateStr).toLocaleDateString(dateLocale.value, { month: 'short', day: 'numeric' })
}

const formatMonth = (monthKey) => {
  if (!monthKey) return ''
  const date = new Date(`${monthKey}-01T00:00:00`)
  return date.toLocaleDateString(dateLocale.value, { month: 'short', year: 'numeric' })
}

const fetchDetailed = async () => {
  try {
    const response = await api.get('/trades/stats/detailed')
    const raw = response.data || {}
    detailed.value = {
      ...emptyDetailed(),
      ...raw,
      long: { ...emptyDirection(), ...(raw.long || {}) },
      short: { ...emptyDirection(), ...(raw.short || {}) },
      byPair: Array.isArray(raw.byPair) ? raw.byPair : [],
      equityCurve: Array.isArray(raw.equityCurve) ? raw.equityCurve : [],
      byMonth: Array.isArray(raw.byMonth) ? raw.byMonth : [],
    }
  } catch (error) {
    detailed.value = emptyDetailed()
    console.error('Failed to fetch detailed statistics:', error)
  }
}

onMounted(() => {
  fetchDetailed()
})
</script>
