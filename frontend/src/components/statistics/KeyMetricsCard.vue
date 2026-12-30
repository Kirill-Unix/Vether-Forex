<template>
  <div class="glass-card p-4 sm:p-6">
    <h3 class="mb-4 text-lg font-semibold">{{ t('stats.keyMetrics') }}</h3>
    <dl class="space-y-3 text-sm">
      <div class="flex items-center justify-between gap-3">
        <dt class="text-vether-text-secondary">{{ t('stats.avgWin') }}</dt>
        <dd class="font-mono font-semibold text-vether-success">{{ formatMoney(detailed.avgWin, true) }}</dd>
      </div>
      <div class="flex items-center justify-between gap-3">
        <dt class="text-vether-text-secondary">{{ t('stats.avgLoss') }}</dt>
        <dd class="font-mono font-semibold text-vether-danger">{{ formatMoney(detailed.avgLoss) }}</dd>
      </div>
      <div class="flex items-center justify-between gap-3">
        <dt class="text-vether-text-secondary">{{ t('stats.profitFactor') }}</dt>
        <dd class="font-mono font-semibold">
          {{ detailed.profitFactor === null ? '—' : detailed.profitFactor.toFixed(2) }}
        </dd>
      </div>
      <div class="flex items-center justify-between gap-3">
        <dt class="text-vether-text-secondary">{{ t('stats.grossProfit') }}</dt>
        <dd class="font-mono font-semibold text-vether-success">{{ formatMoney(detailed.grossProfit, true) }}</dd>
      </div>
      <div class="flex items-center justify-between gap-3">
        <dt class="text-vether-text-secondary">{{ t('stats.grossLoss') }}</dt>
        <dd class="font-mono font-semibold text-vether-danger">-{{ formatMoney(detailed.grossLoss) }}</dd>
      </div>
    </dl>
  </div>
</template>

<script setup>
import { useI18n } from '../../i18n'
import { formatMoney } from '../../utils/format'

defineProps({
  detailed: {
    type: Object,
    required: true,
  },
})

const { t } = useI18n()
</script>
