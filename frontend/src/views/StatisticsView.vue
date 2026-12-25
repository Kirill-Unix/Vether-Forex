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

        <div class="grid grid-cols-1 md:grid-cols-3 gap-6">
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

          <div class="glass-card p-6">
            <h3 class="mb-4 text-lg font-semibold">{{ t('stats.bestTrade') }} / {{ t('stats.worstTrade') }}</h3>
            <div class="space-y-4">
              <div v-if="detailed.bestTrade" class="rounded-xl border border-vether-success/25 bg-vether-success/10 p-3">
                <div class="flex items-center justify-between">
                  <span class="font-semibold">{{ detailed.bestTrade.pair }}</span>
                  <span class="font-mono font-semibold text-vether-success">
                    {{ formatMoney(detailed.bestTrade.profitLoss, true) }}
                  </span>
                </div>
                <p class="mt-1 text-xs text-vether-text-secondary">{{ detailed.bestTrade.direction }}</p>
              </div>
              <div v-if="detailed.worstTrade" class="rounded-xl border border-vether-danger/25 bg-vether-danger/10 p-3">
                <div class="flex items-center justify-between">
                  <span class="font-semibold">{{ detailed.worstTrade.pair }}</span>
                  <span class="font-mono font-semibold text-vether-danger">
                    {{ formatMoney(detailed.worstTrade.profitLoss, true) }}
                  </span>
                </div>
                <p class="mt-1 text-xs text-vether-text-secondary">{{ detailed.worstTrade.direction }}</p>
              </div>
            </div>
          </div>

          <div class="glass-card p-6">
            <h3 class="mb-4 text-lg font-semibold">{{ t('stats.byMonth') }}</h3>
            <div v-if="detailed.byMonth.length" class="space-y-3">
              <div
                v-for="month in detailed.byMonth"
                :key="month.month"
                class="flex items-center justify-between rounded-xl bg-vether-surface/50 px-3 py-2.5 text-sm"
              >
                <div>
                  <p class="font-medium">{{ formatMonth(month.month) }}</p>
                  <p class="text-xs text-vether-text-secondary">{{ month.trades }} {{ t('stats.trades').toLowerCase() }} · {{ month.winRate }}%</p>
                </div>
                <span
                  class="font-mono font-semibold"
                  :class="month.profit >= 0 ? 'text-vether-success' : 'text-vether-danger'"
                >
                  {{ formatMoney(month.profit, true) }}
                </span>
              </div>
            </div>
            <p v-else class="text-sm text-vether-text-secondary">{{ t('stats.noData') }}</p>
          </div>
        </div>

        <div class="glass-card p-6">
          <h3 class="mb-4 text-lg font-semibold">{{ t('stats.byPair') }}</h3>
          <div v-if="detailed.byPair.length" class="overflow-x-auto">
            <table class="w-full text-sm">
              <thead>
                <tr class="border-b border-vether-border text-left text-xs uppercase tracking-wider text-vether-text-secondary">
                  <th class="pb-3 pr-4 font-semibold">{{ t('stats.pair') }}</th>
                  <th class="pb-3 pr-4 font-semibold">{{ t('stats.trades') }}</th>
                  <th class="pb-3 pr-4 font-semibold">{{ t('stats.winRate') }}</th>
                  <th class="pb-3 text-right font-semibold">{{ t('stats.profit') }}</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-vether-border/60">
                <tr v-for="row in detailed.byPair" :key="row.pair">
                  <td class="py-3 pr-4 font-semibold">{{ row.pair }}</td>
                  <td class="py-3 pr-4 text-vether-text-secondary">
                    {{ row.total }} <span class="text-xs">({{ row.wins }}W / {{ row.losses }}L)</span>
                  </td>
                  <td class="py-3 pr-4">
                    <div class="flex items-center gap-3">
                      <div class="h-1.5 w-24 overflow-hidden rounded-full bg-vether-surface">
                        <div
                          class="h-full rounded-full bg-gradient-to-r from-vether-primary to-vether-primary-light"
                          :style="{ width: `${row.winRate}%` }"
                        ></div>
                      </div>
                      <span class="font-mono text-xs">{{ row.winRate }}%</span>
                    </div>
                  </td>
                  <td
                    class="py-3 text-right font-mono font-semibold"
                    :class="row.profit >= 0 ? 'text-vether-success' : 'text-vether-danger'"
                  >
                    {{ formatMoney(row.profit, true) }}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
          <p v-else class="text-sm text-vether-text-secondary">{{ t('stats.noData') }}</p>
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
