<template>
  <AppLayout>
    <div class="space-y-4 sm:space-y-6">
      <router-link
        to="/statistics"
        class="glass-card-hover group flex items-center justify-between gap-3 p-4 sm:p-5"
      >
        <div class="flex min-w-0 items-center gap-3 sm:gap-4">
          <div class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-vether-primary/20 text-vether-primary-light sm:h-12 sm:w-12">
            <svg class="h-5 w-5 sm:h-6 sm:w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
            </svg>
          </div>
          <div class="min-w-0">
            <p class="text-sm font-semibold sm:text-base">{{ t('stats.openDetailed') }}</p>
            <p class="text-xs text-vether-text-secondary sm:text-sm">{{ t('stats.openDetailedDesc') }}</p>
          </div>
        </div>
        <svg
          class="h-5 w-5 shrink-0 text-vether-text-secondary transition-all group-hover:translate-x-0.5 group-hover:text-vether-primary-light"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
        >
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7" />
        </svg>
      </router-link>

      <div class="grid grid-cols-1 gap-4 sm:gap-6 lg:grid-cols-2">
        <div class="glass-card p-4 sm:p-6">
          <div class="flex items-center justify-between gap-3">
            <h3 class="min-w-0 text-base font-semibold sm:text-lg">{{ t('dashboard.recentTrades') }}</h3>
            <router-link to="/journal" class="shrink-0 text-sm text-vether-primary-light hover:underline">
              {{ t('dashboard.viewAll') }}
            </router-link>
          </div>

          <div v-if="loading" class="mt-4 space-y-3">
            <div
              v-for="n in 4"
              :key="n"
              class="flex animate-pulse items-center justify-between gap-3 rounded-xl bg-vether-surface/50 p-3"
            >
              <div class="flex items-center gap-3">
                <div class="h-10 w-10 rounded-lg bg-vether-border/50"></div>
                <div class="space-y-2">
                  <div class="h-4 w-24 rounded bg-vether-border/50"></div>
                  <div class="h-3 w-12 rounded bg-vether-border/50"></div>
                </div>
              </div>
              <div class="space-y-2">
                <div class="ml-auto h-4 w-16 rounded bg-vether-border/50"></div>
                <div class="ml-auto h-3 w-12 rounded bg-vether-border/50"></div>
              </div>
            </div>
          </div>

          <div v-else-if="loadError" class="flex flex-col items-center gap-3 py-8 text-center">
            <p class="text-sm text-vether-text-secondary">{{ t('common.loadError') }}</p>
            <button type="button" class="btn-secondary px-4 py-2 text-sm" @click="fetchRecentTrades()">
              {{ t('common.retry') }}
            </button>
          </div>

          <div v-else class="mt-4 space-y-3">
            <div v-if="recentTrades.length === 0">
              <EmptyState :title="t('dashboard.noTrades')">
                <template #icon>
                  <svg class="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
                  </svg>
                </template>
                <template #action>
                  <router-link to="/journal" class="btn-primary inline-flex items-center px-5 py-2.5 text-sm">
                    {{ t('dashboard.addFirstTrade') }}
                  </router-link>
                </template>
              </EmptyState>
            </div>

            <div
              v-for="trade in recentTrades"
              :key="trade.id"
              class="flex items-center justify-between gap-3 rounded-xl bg-vether-surface/50 p-3 transition-colors hover:bg-vether-surface"
            >
              <div class="flex min-w-0 items-center gap-3">
                <div
                  class="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg font-bold"
                  :class="(trade.profit_loss || 0) >= 0 ? 'bg-vether-success/20 text-vether-success' : 'bg-vether-danger/20 text-vether-danger'"
                >
                  {{ (trade.pair || '').slice(0, 2) }}
                </div>
                <div class="min-w-0">
                  <p class="truncate font-medium">{{ trade.pair }}</p>
                  <p class="text-xs text-vether-text-secondary">{{ trade.direction }}</p>
                </div>
              </div>
              <div class="shrink-0 text-right">
                <p
                  class="whitespace-nowrap font-semibold tabular-nums"
                  :class="trade.profit_loss == null ? 'text-vether-text-secondary' : (trade.profit_loss >= 0 ? 'text-vether-success' : 'text-vether-danger')"
                >
                  {{ trade.profit_loss == null ? '—' : formatMoney(trade.profit_loss, true) }}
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
              class="group flex items-center gap-3 rounded-xl border border-transparent bg-vether-surface/50 p-4 transition-all hover:border-vether-primary/30 hover:bg-vether-primary/10 sm:gap-4"
            >
              <div class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-vether-primary/20 transition-transform group-hover:scale-110 sm:h-12 sm:w-12">
                <svg class="h-5 w-5 text-vether-primary-light sm:h-6 sm:w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4" />
                </svg>
              </div>
              <div class="min-w-0">
                <p class="font-medium">{{ t('dashboard.logNewTrade') }}</p>
                <p class="text-xs text-vether-text-secondary sm:text-sm">{{ t('dashboard.logNewTradeDesc') }}</p>
              </div>
            </router-link>

            <router-link
              to="/trading-system"
              class="group flex items-center gap-3 rounded-xl border border-transparent bg-vether-surface/50 p-4 transition-all hover:border-vether-primary/30 hover:bg-vether-primary/10 sm:gap-4"
            >
              <div class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-vether-accent/20 transition-transform group-hover:scale-110 sm:h-12 sm:w-12">
                <svg class="h-5 w-5 text-vether-accent sm:h-6 sm:w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                </svg>
              </div>
              <div class="min-w-0">
                <p class="font-medium">{{ t('dashboard.editSystem') }}</p>
                <p class="text-xs text-vether-text-secondary sm:text-sm">{{ t('dashboard.editSystemDesc') }}</p>
              </div>
            </router-link>

            <router-link
              to="/skills"
              class="group flex items-center gap-3 rounded-xl border border-transparent bg-vether-surface/50 p-4 transition-all hover:border-vether-primary/30 hover:bg-vether-primary/10 sm:gap-4"
            >
              <div class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-vether-success/20 transition-transform group-hover:scale-110 sm:h-12 sm:w-12">
                <svg class="h-5 w-5 text-vether-success sm:h-6 sm:w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                </svg>
              </div>
              <div class="min-w-0">
                <p class="font-medium">{{ t('dashboard.trackSkills') }}</p>
                <p class="text-xs text-vether-text-secondary sm:text-sm">{{ t('dashboard.trackSkillsDesc') }}</p>
              </div>
            </router-link>
          </div>
        </div>
      </div>
    </div>
  </AppLayout>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import AppLayout from '../components/layout/AppLayout.vue'
import EmptyState from '../components/common/EmptyState.vue'
import api from '../api'
import { useI18n } from '../i18n'
import { formatDate as formatDateValue, formatMoney } from '../utils/format'

const { t, locale } = useI18n()

const recentTrades = ref([])
const loading = ref(true)
const loadError = ref(false)

const formatDate = (value) => formatDateValue(value, locale.value)

const fetchRecentTrades = async () => {
  loading.value = true
  loadError.value = false
  try {
    const response = await api.get('/trades/?limit=5')
    recentTrades.value = response.data || []
  } catch (error) {
    console.error('Failed to fetch trades:', error)
    loadError.value = true
  } finally {
    loading.value = false
  }
}

onMounted(() => {
  fetchRecentTrades()
})
</script>
