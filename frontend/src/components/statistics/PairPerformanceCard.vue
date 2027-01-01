<template>
  <div class="glass-card p-4 sm:p-6 lg:col-span-2">
    <h3 class="mb-5 text-lg font-semibold">{{ t('stats.byPair') }}</h3>
    <div v-if="detailed.byPair.length" class="space-y-4">
      <div
        v-for="row in detailed.byPair"
        :key="row.pair"
        class="grid grid-cols-[4rem_minmax(0,1fr)_auto] items-center gap-2 sm:grid-cols-[5rem_minmax(0,1fr)_auto] sm:gap-3"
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
          class="whitespace-nowrap pl-1 text-right font-mono text-xs font-semibold"
          :class="row.profit >= 0 ? 'text-vether-success' : 'text-vether-danger'"
        >
          {{ formatMoney(row.profit, true) }}
        </span>
      </div>
    </div>
    <p v-else class="text-sm text-vether-text-secondary">{{ t('stats.noData') }}</p>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { useI18n } from '../../i18n'
import { formatMoney } from '../../utils/format'
import { calculatePairBarWidth, calculatePairMax } from '../../utils/statistics'

const props = defineProps({
  detailed: {
    type: Object,
    required: true,
  },
})

const { t } = useI18n()
const byPairMax = computed(() => calculatePairMax(props.detailed.byPair))

const pairBarWidth = (row) => calculatePairBarWidth(row.profit, byPairMax.value)
</script>
