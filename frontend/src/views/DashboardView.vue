<template>
  <AppLayout>
    <div class="space-y-4 sm:space-y-6">
      <router-link
        to="/statistics"
        class="glass-card-hover group flex items-center justify-between gap-3 p-4 sm:p-5"
      >
        <div class="flex items-center gap-4">
          <div class="flex h-12 w-12 items-center justify-center rounded-xl bg-vether-primary/20 text-vether-primary-light">
            <svg class="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
            </svg>
          </div>
          <div>
            <p class="font-semibold">{{ t('stats.openDetailed') }}</p>
            <p class="text-sm text-vether-text-secondary">{{ t('stats.openDetailedDesc') }}</p>
          </div>
        </div>
        <svg
          class="w-5 h-5 text-vether-text-secondary transition-all group-hover:translate-x-0.5 group-hover:text-vether-primary-light"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
        >
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7" />
        </svg>
      </router-link>

      <div class="grid grid-cols-1 gap-4 sm:gap-6 lg:grid-cols-2">
        <div class="glass-card p-4 sm:p-6">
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

        <div class="glass-card p-4 sm:p-6">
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
import api from '../api'
import { useI18n } from '../i18n'

const { t, locale } = useI18n()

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

const fetchRecentTrades = async () => {
  try {
    const response = await api.get('/trades?limit=5')
    recentTrades.value = response.data || []
  } catch (error) {
    console.error('Failed to fetch trades:', error)
  }
}

onMounted(() => {
  fetchRecentTrades()
})
</script>
