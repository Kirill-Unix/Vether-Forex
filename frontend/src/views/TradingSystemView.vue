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

        <SystemFieldCard
          v-for="section in textSections"
          :key="section.key"
          :model-value="system[section.key]"
          :title="t(section.titleKey)"
          :label="section.labelKey ? t(section.labelKey) : ''"
          :icon-path="section.iconPath"
          :icon-class="section.iconClass"
          :placeholder="t(section.placeholderKey)"
          @update:model-value="system[section.key] = $event"
        />
      </div>
    </div>
  </AppLayout>
</template>

<script setup>
import { onMounted, ref } from 'vue'
import AppLayout from '../components/layout/AppLayout.vue'
import SystemFieldCard from '../components/trading-system/SystemFieldCard.vue'
import api from '../api'
import { useI18n } from '../i18n'
import { useToast } from '../composables/useToast'

const TRADING_SYSTEMS_ENDPOINT = '/trading-systems/'

const textSections = [
  {
    key: 'strategy',
    titleKey: 'system.strategyDetails',
    labelKey: 'system.strategyRules',
    iconPath:
      'M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2',
    iconClass: 'text-vether-primary-light',
    placeholderKey: 'system.strategyPh',
  },
  {
    key: 'entry_rules',
    titleKey: 'system.entry',
    iconPath: 'M7 11l5-5m0 0l5 5m-5-5v12',
    iconClass: 'text-vether-success',
    placeholderKey: 'system.entryPh',
  },
  {
    key: 'exit_rules',
    titleKey: 'system.exit',
    iconPath: 'M17 13l-5 5m0 0l-5-5m5 5V6',
    iconClass: 'text-vether-danger',
    placeholderKey: 'system.exitPh',
  },
  {
    key: 'risk_management',
    titleKey: 'system.risk',
    iconPath:
      'M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z',
    iconClass: 'text-vether-warning',
    placeholderKey: 'system.riskPh',
  },
  {
    key: 'notes',
    titleKey: 'system.notes',
    iconPath:
      'M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z',
    iconClass: 'text-vether-accent',
    placeholderKey: 'system.notesPh',
  },
]

const createEmptySystem = () => ({
  title: '',
  description: '',
  strategy: '',
  entry_rules: '',
  exit_rules: '',
  risk_management: '',
  notes: '',
})

const { t } = useI18n()
const toast = useToast()

const systemId = ref(null)
const loading = ref(true)
const loadError = ref(false)
const saving = ref(false)
const system = ref(createEmptySystem())

const saveSystem = async () => {
  if (systemId.value) {
    await api.put(`${TRADING_SYSTEMS_ENDPOINT}${systemId.value}`, system.value)
    return
  }
  const response = await api.post(TRADING_SYSTEMS_ENDPOINT, system.value)
  systemId.value = response.data.id
}

const handleSave = async () => {
  if (saving.value) return
  saving.value = true
  try {
    await saveSystem()
    toast.success(t('system.savedAlert'))
  } catch {
    toast.error(t('system.saveErrorAlert'))
  } finally {
    saving.value = false
  }
}

const applyLoadedSystem = (data) => {
  if (!data.length) return
  system.value = data[0]
  systemId.value = data[0].id
}

const fetchTradingSystem = async () => {
  loading.value = true
  loadError.value = false
  try {
    const response = await api.get(TRADING_SYSTEMS_ENDPOINT)
    applyLoadedSystem(response.data || [])
  } catch {
    loadError.value = true
  } finally {
    loading.value = false
  }
}

onMounted(() => {
  fetchTradingSystem()
})
</script>
