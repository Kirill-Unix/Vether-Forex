<template>
  <div class="space-y-4 sm:space-y-6">
    <div class="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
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

    <div class="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
      <div v-for="card in secondaryCards" :key="card.labelKey" class="glass-card p-3 sm:p-4">
        <p class="text-[10px] uppercase leading-tight tracking-wider text-vether-text-secondary sm:text-xs">{{ t(card.labelKey) }}</p>
        <p class="mt-1 text-xl font-bold sm:text-2xl" :class="card.valueClass">{{ card.value }}</p>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import StatCard from '../dashboard/StatCard.vue'
import { useI18n } from '../../i18n'
import { formatMoney } from '../../utils/format'

const props = defineProps({
  detailed: {
    type: Object,
    required: true,
  },
})

const { t } = useI18n()

const secondaryCards = computed(() => [
  {
    labelKey: 'stats.winningTrades',
    value: props.detailed.winningTrades,
    valueClass: 'text-vether-success',
  },
  {
    labelKey: 'stats.losingTrades',
    value: props.detailed.losingTrades,
    valueClass: 'text-vether-danger',
  },
  {
    labelKey: 'stats.breakevenTrades',
    value: props.detailed.breakevenTrades,
    valueClass: 'text-vether-warning',
  },
  {
    labelKey: 'stats.openTrades',
    value: props.detailed.openTrades,
    valueClass: 'text-vether-primary-light',
  },
])
</script>
