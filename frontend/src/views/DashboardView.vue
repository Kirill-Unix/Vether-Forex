<template>
  <AppLayout>
    <div class="space-y-6">
      <!-- Stats Grid -->
      <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard
          :title="t('dashboard.totalTrades')"
          :value="stats.totalTrades"
          icon="chart"
          color="primary"
        />
        <StatCard
          :title="t('dashboard.winRate')"
          :value="`${stats.winRate}%`"
          icon="trophy"
          color="success"
        />
        <StatCard
          :title="t('dashboard.totalPnl')"
          :value="formatMoney(stats.totalProfit)"
          icon="dollar"
          :color="stats.totalProfit >= 0 ? 'success' : 'danger'"
        />
        <StatCard
          :title="t('dashboard.avgRr')"
          :value="stats.avgRR"
          icon="target"
          color="warning"
        />
      </div>

      <!-- Recent Activity -->
      <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <!-- Recent Trades -->
        <div class="glass-card p-6">
          <div class="flex items-center justify-between mb-4">
            <h3 class="text-lg font-semibold">{{ t('dashboard.recentTrades') }}</h3>
            <router-link to="/journal" class="text-sm text-vether-primary-light hover:underline">
              {{ t('dashboard.viewAll') }}
            </router-link>
          </div>

          <div class="space-y-3">
            <div v-if="recentTrades.length === 0" class="text-center py-8 text-vether-text-secondary">
              <p>{{ t('dashboard.noTrades') }}</p>
              <router-link to="/journal" class="text-vether-primary-light hover:underline text-sm mt-2">
                {{ t('dashboard.addFirstTrade') }}
              </router-link>
            </div>

            <div
              v-for="trade in recentTrades"
              :key="trade.id"
              class="flex items-center justify-between p-3 rounded-xl bg-vether-surface/50 hover:bg-vether-surface transition-colors"
            >
              <div class="flex items-center gap-3">
                <div
                  class="w-10 h-10 rounded-lg flex items-center justify-center font-bold"
                  :class="(trade.profit_loss || 0) >= 0 ? 'bg-vether-success/20 text-vether-success' : 'bg-vether-danger/20 text-vether-danger'"
                >
                  {{ trade.pair.slice(0, 2) }}
                </div>
                <div>
                  <p class="font-medium">{{ trade.pair }}</p>
                  <p class="text-xs text-vether-text-secondary">{{ trade.direction }}</p>
                </div>
              </div>
              <div class="text-right">
                <p
                  class="font-semibold"
                  :class="(trade.profit_loss || 0) >= 0 ? 'text-vether-success' : 'text-vether-danger'"
                >
                  {{ formatMoney(trade.profit_loss, true) }}
                </p>
                <p class="text-xs text-vether-text-secondary">{{ formatDate(trade.entry_date) }}</p>
              </div>
            </div>
          </div>
        </div>

        <!-- Quick Actions -->
        <div class="glass-card p-6">
          <h3 class="text-lg font-semibold mb-4">{{ t('dashboard.quickActions') }}</h3>

          <div class="space-y-3">
            <router-link
              to="/journal"
              class="flex items-center gap-4 p-4 rounded-xl bg-vether-surface/50 hover:bg-vether-primary/10 hover:border-vether-primary/30 border border-transparent transition-all group"
            >
              <div class="w-12 h-12 rounded-xl bg-vether-primary/20 flex items-center justify-center group-hover:scale-110 transition-transform">
                <svg class="w-6 h-6 text-vether-primary-light" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4" />
                </svg>
              </div>
              <div>
                <p class="font-medium">{{ t('dashboard.logNewTrade') }}</p>
                <p class="text-sm text-vether-text-secondary">{{ t('dashboard.logNewTradeDesc') }}</p>
              </div>
            </router-link>

            <router-link
              to="/trading-system"
              class="flex items-center gap-4 p-4 rounded-xl bg-vether-surface/50 hover:bg-vether-primary/10 hover:border-vether-primary/30 border border-transparent transition-all group"
            >
              <div class="w-12 h-12 rounded-xl bg-vether-accent/20 flex items-center justify-center group-hover:scale-110 transition-transform">
                <svg class="w-6 h-6 text-vether-accent" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                </svg>
              </div>
              <div>
                <p class="font-medium">{{ t('dashboard.editSystem') }}</p>
                <p class="text-sm text-vether-text-secondary">{{ t('dashboard.editSystemDesc') }}</p>
              </div>
            </router-link>

            <router-link
              to="/skills"
              class="flex items-center gap-4 p-4 rounded-xl bg-vether-surface/50 hover:bg-vether-primary/10 hover:border-vether-primary/30 border border-transparent transition-all group"
            >
              <div class="w-12 h-12 rounded-xl bg-vether-success/20 flex items-center justify-center group-hover:scale-110 transition-transform">
                <svg class="w-6 h-6 text-vether-success" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                </svg>
              </div>
              <div>
                <p class="font-medium">{{ t('dashboard.trackSkills') }}</p>
                <p class="text-sm text-vether-text-secondary">{{ t('dashboard.trackSkillsDesc') }}</p>
              </div>
            </router-link>
          </div>
        </div>
      </div>
    </div>
  </AppLayout>
</template>

<script setup>
import { ref, onMounted, computed } from 'vue'
import AppLayout from '../components/layout/AppLayout.vue'
import StatCard from '../components/dashboard/StatCard.vue'
import api from '../api'
import { useI18n } from '../i18n'

const { t, locale } = useI18n()

const defaultStats = {
  totalTrades: 0,
  winRate: 0,
  totalProfit: 0,
  avgRR: '0:0'
}

const stats = ref({ ...defaultStats })

const recentTrades = ref([])

const dateLocale = computed(() => (locale.value === 'ru' ? 'ru-RU' : 'en-US'))

const formatDate = (dateStr) => {
  if (!dateStr) return ''
  const date = new Date(dateStr)
  return date.toLocaleDateString(dateLocale.value, { month: 'short', day: 'numeric' })
}

const formatMoney = (value, signed = false) => {
  const num = Number(value) || 0
  const abs = Math.abs(num).toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 2 })
  if (num < 0) return `-$${abs}`
  return signed ? `+$${abs}` : `$${abs}`
}

const fetchStats = async () => {
  try {
    const response = await api.get('/trades/stats/summary')
    const raw = response.data || {}
    stats.value = {
      totalTrades: raw.totalTrades ?? raw.total_trades ?? defaultStats.totalTrades,
      winRate: raw.winRate ?? raw.win_rate ?? defaultStats.winRate,
      totalProfit: raw.totalProfit ?? raw.total_profit ?? defaultStats.totalProfit,
      avgRR: raw.avgRR ?? (raw.avg_rr ? `1:${Number(raw.avg_rr).toFixed(2)}` : defaultStats.avgRR)
    }
  } catch (error) {
    stats.value = { ...defaultStats }
    console.error('Failed to fetch stats:', error)
  }
}

const fetchRecentTrades = async () => {
  try {
    const response = await api.get('/trades?limit=5')
    recentTrades.value = response.data
  } catch (error) {
    console.error('Failed to fetch trades:', error)
  }
}

onMounted(() => {
  fetchStats()
  fetchRecentTrades()
})
</script>
