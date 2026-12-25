<template>
  <AppLayout>
    <div class="space-y-4 sm:space-y-6">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 class="text-xl font-bold sm:text-2xl">{{ t('system.title') }}</h2>
          <p class="mt-1 text-sm text-vether-text-secondary sm:text-base">{{ t('system.subtitle') }}</p>
        </div>
        <button @click="handleSave" class="btn-primary whitespace-nowrap text-sm sm:text-base">
          {{ t('system.save') }}
        </button>
      </div>

      <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <!-- Basic Info -->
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

        <!-- Strategy -->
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
              <textarea v-model="system.strategy" rows="6" class="input-field" :placeholder="t('system.strategyPh')"></textarea>
            </div>
          </div>
        </div>

        <!-- Entry Rules -->
        <div class="glass-card p-4 sm:p-6">
          <h3 class="text-lg font-semibold mb-4 flex items-center gap-2">
            <svg class="w-5 h-5 text-vether-success" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M7 11l5-5m0 0l5 5m-5-5v12" />
            </svg>
            {{ t('system.entry') }}
          </h3>

          <div>
            <textarea v-model="system.entry_rules" rows="6" class="input-field" :placeholder="t('system.entryPh')"></textarea>
          </div>
        </div>

        <!-- Exit Rules -->
        <div class="glass-card p-4 sm:p-6">
          <h3 class="text-lg font-semibold mb-4 flex items-center gap-2">
            <svg class="w-5 h-5 text-vether-danger" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 13l-5 5m0 0l-5-5m5 5V6" />
            </svg>
            {{ t('system.exit') }}
          </h3>

          <div>
            <textarea v-model="system.exit_rules" rows="6" class="input-field" :placeholder="t('system.exitPh')"></textarea>
          </div>
        </div>

        <!-- Risk Management -->
        <div class="glass-card p-4 sm:p-6">
          <h3 class="text-lg font-semibold mb-4 flex items-center gap-2">
            <svg class="w-5 h-5 text-vether-warning" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
            {{ t('system.risk') }}
          </h3>

          <div>
            <textarea v-model="system.risk_management" rows="6" class="input-field" :placeholder="t('system.riskPh')"></textarea>
          </div>
        </div>

        <!-- Notes -->
        <div class="glass-card p-4 sm:p-6">
          <h3 class="text-lg font-semibold mb-4 flex items-center gap-2">
            <svg class="w-5 h-5 text-vether-accent" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
            </svg>
            {{ t('system.notes') }}
          </h3>

          <div>
            <textarea v-model="system.notes" rows="6" class="input-field" :placeholder="t('system.notesPh')"></textarea>
          </div>
        </div>
      </div>
    </div>
  </AppLayout>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import AppLayout from '../components/layout/AppLayout.vue'
import api from '../api'
import { useI18n } from '../i18n'

const { t } = useI18n()

const systemId = ref(null)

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
  try {
    if (systemId.value) {
      await api.put(`/trading-systems/${systemId.value}`, system.value)
    } else {
      const response = await api.post('/trading-systems/', system.value)
      systemId.value = response.data.id
    }
    alert(t('system.savedAlert'))
  } catch (error) {
    console.error('Failed to save:', error)
    alert(t('system.saveErrorAlert'))
  }
}

const fetchTradingSystem = async () => {
  try {
    const response = await api.get('/trading-systems/')
    if (response.data.length > 0) {
      system.value = response.data[0]
      systemId.value = response.data[0].id
    }
  } catch (error) {
    console.error('Failed to fetch:', error)
  }
}

onMounted(() => {
  fetchTradingSystem()
})
</script>
