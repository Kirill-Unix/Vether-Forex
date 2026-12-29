<template>
  <AppLayout>
    <div class="space-y-4 sm:space-y-6">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div class="hidden min-w-0 sm:block">
          <h2 class="text-xl font-bold sm:text-2xl">{{ t('system.title') }}</h2>
          <p class="mt-1 text-sm text-vether-text-secondary sm:text-base">{{ t('system.subtitle') }}</p>
        </div>
        <button
          type="button"
          :disabled="loading || loadError || saving"
          @click="handleSave"
          class="btn-primary ml-auto whitespace-nowrap px-5 py-2.5 text-sm disabled:cursor-not-allowed disabled:opacity-60 sm:px-6 sm:py-3 sm:text-base"
        >
          {{ t('system.save') }}
        </button>
      </div>

      <div
        v-if="notice"
        class="flex items-start gap-2 rounded-xl border px-4 py-3 text-sm"
        :class="notice.type === 'success'
          ? 'border-vether-success/40 bg-vether-success/10 text-vether-success'
          : 'border-vether-accent/40 bg-vether-accent/10 text-vether-accent'"
        role="status"
      >
        <span>{{ notice.text }}</span>
      </div>

      <div v-if="loadError" class="glass-card flex flex-col items-center gap-3 p-8 text-center">
        <p class="text-sm text-vether-text-secondary">{{ t('common.loadError') }}</p>
        <button type="button" class="btn-secondary px-4 py-2 text-sm" @click="fetchTradingSystem()">
          {{ t('common.retry') }}
        </button>
      </div>

      <div v-else-if="loading" class="grid grid-cols-1 gap-4 sm:gap-6 lg:grid-cols-2">
        <div v-for="n in 4" :key="n" class="glass-card animate-pulse p-4 sm:p-6">
          <div class="h-5 w-40 rounded bg-vether-border/50"></div>
          <div class="mt-4 space-y-2">
            <div class="h-3 w-24 rounded bg-vether-border/40"></div>
            <div class="h-10 w-full rounded-xl bg-vether-border/40"></div>
          </div>
          <div class="mt-4 space-y-2">
            <div class="h-3 w-28 rounded bg-vether-border/40"></div>
            <div class="h-16 w-full rounded-xl bg-vether-border/40"></div>
          </div>
        </div>
      </div>

      <div v-else class="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div class="glass-card p-4 sm:p-6">
          <h3 class="text-lg font-semibold mb-4 flex items-center gap-2">
            <svg class="w-5 h-5 text-vether-primary-light" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            {{ t('system.basic') }}
          </h3>

          <div class="space-y-4">
            <div>
              <label class="block text-sm font-medium mb-2">{{ t('system.strategyName') }}</label>
              <input v-model="system.title" class="input-field" :placeholder="t('system.strategyNamePh')" />
            </div>

            <div>
              <label class="block text-sm font-medium mb-2">{{ t('system.description') }}</label>
              <textarea v-model="system.description" rows="3" class="input-field" :placeholder="t('system.descriptionPh')"></textarea>
            </div>
          </div>
        </div>

        <div class="glass-card p-4 sm:p-6">
          <h3 class="text-lg font-semibold mb-4 flex items-center gap-2">
            <svg class="w-5 h-5 text-vether-primary-light" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
            </svg>
            {{ t('system.strategyDetails') }}
          </h3>

          <div class="space-y-4">
            <div>
              <label class="block text-sm font-medium mb-2">{{ t('system.strategyRules') }}</label>
              <textarea v-model="system.strategy" rows="4" class="input-field min-h-[110px] sm:min-h-[150px]" :placeholder="t('system.strategyPh')"></textarea>
            </div>
          </div>
        </div>

        <div class="glass-card p-4 sm:p-6">
          <h3 class="text-lg font-semibold mb-4 flex items-center gap-2">
            <svg class="w-5 h-5 text-vether-success" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M7 11l5-5m0 0l5 5m-5-5v12" />
            </svg>
            {{ t('system.entry') }}
          </h3>

          <div>
            <textarea v-model="system.entry_rules" rows="4" class="input-field min-h-[110px] sm:min-h-[150px]" :placeholder="t('system.entryPh')"></textarea>
          </div>
        </div>

        <div class="glass-card p-4 sm:p-6">
          <h3 class="text-lg font-semibold mb-4 flex items-center gap-2">
            <svg class="w-5 h-5 text-vether-danger" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 13l-5 5m0 0l-5-5m5 5V6" />
            </svg>
            {{ t('system.exit') }}
          </h3>

          <div>
            <textarea v-model="system.exit_rules" rows="4" class="input-field min-h-[110px] sm:min-h-[150px]" :placeholder="t('system.exitPh')"></textarea>
          </div>
        </div>

        <div class="glass-card p-4 sm:p-6">
          <h3 class="text-lg font-semibold mb-4 flex items-center gap-2">
            <svg class="w-5 h-5 text-vether-warning" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
            {{ t('system.risk') }}
          </h3>

          <div>
            <textarea v-model="system.risk_management" rows="4" class="input-field min-h-[110px] sm:min-h-[150px]" :placeholder="t('system.riskPh')"></textarea>
          </div>
        </div>

        <div class="glass-card p-4 sm:p-6">
          <h3 class="text-lg font-semibold mb-4 flex items-center gap-2">
            <svg class="w-5 h-5 text-vether-accent" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
            </svg>
            {{ t('system.notes') }}
          </h3>

          <div>
            <textarea v-model="system.notes" rows="4" class="input-field min-h-[110px] sm:min-h-[150px]" :placeholder="t('system.notesPh')"></textarea>
          </div>
        </div>
      </div>
    </div>
  </AppLayout>
</template>

<script setup>
import { ref, onMounted, onUnmounted } from 'vue'
import AppLayout from '../components/layout/AppLayout.vue'
import api from '../api'
import { useI18n } from '../i18n'

const { t } = useI18n()

const systemId = ref(null)
const notice = ref(null)
const loading = ref(true)
const loadError = ref(false)
const saving = ref(false)
let noticeTimer = null

const showNotice = (type, text) => {
  notice.value = { type, text }
  clearTimeout(noticeTimer)
  noticeTimer = setTimeout(() => {
    notice.value = null
  }, 3500)
}

const system = ref({
  title: '',
  description: '',
  strategy: '',
  entry_rules: '',
  exit_rules: '',
  risk_management: '',
  notes: ''
})

const handleSave = async () => {
  if (saving.value) return
  saving.value = true
  try {
    if (systemId.value) {
      await api.put(`/trading-systems/${systemId.value}`, system.value)
    } else {
      const response = await api.post('/trading-systems/', system.value)
      systemId.value = response.data.id
    }
    showNotice('success', t('system.savedAlert'))
  } catch (error) {
    console.error('Failed to save:', error)
    showNotice('error', t('system.saveErrorAlert'))
  } finally {
    saving.value = false
  }
}

const fetchTradingSystem = async () => {
  loading.value = true
  loadError.value = false
  try {
    const response = await api.get('/trading-systems/')
    const data = response.data || []
    if (data.length > 0) {
      system.value = data[0]
      systemId.value = data[0].id
    }
  } catch (error) {
    console.error('Failed to fetch:', error)
    loadError.value = true
  } finally {
    loading.value = false
  }
}

onMounted(() => {
  fetchTradingSystem()
})

onUnmounted(() => {
  clearTimeout(noticeTimer)
})
</script>
