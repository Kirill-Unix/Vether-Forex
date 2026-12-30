<template>
  <div class="glass-card p-4 sm:p-5">
    <p class="mb-3 text-xs uppercase tracking-wider text-vether-text-secondary">{{ t(titleKey) }}</p>
    <div v-if="trade" class="flex items-center justify-between gap-3">
      <div class="flex min-w-0 items-center gap-3">
        <span class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl" :class="style.iconWrapper">
          <svg class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" :d="style.iconPath" />
          </svg>
        </span>
        <div class="min-w-0">
          <p class="truncate font-semibold">{{ trade.pair }}</p>
          <p class="text-xs text-vether-text-secondary">{{ trade.direction }}</p>
        </div>
      </div>
      <span class="shrink-0 font-mono text-base font-bold sm:text-lg" :class="style.amount">
        {{ formatMoney(trade.profitLoss, true) }}
      </span>
    </div>
    <p v-else class="text-sm text-vether-text-secondary">{{ t('stats.noClosedTrades') }}</p>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { useI18n } from '../../i18n'
import { formatMoney } from '../../utils/format'

const STYLES = {
  best: {
    iconWrapper: 'bg-vether-success/15 text-vether-success',
    amount: 'text-vether-success',
    iconPath: 'M13 7h8m0 0v8m0-8l-8 8-4-4-6 6',
  },
  worst: {
    iconWrapper: 'bg-vether-danger/15 text-vether-danger',
    amount: 'text-vether-danger',
    iconPath: 'M13 17h8m0 0v-8m0 8l-8-8-4 4-6-6',
  },
}

const props = defineProps({
  titleKey: {
    type: String,
    required: true,
  },
  trade: {
    type: Object,
    default: null,
  },
  tone: {
    type: String,
    default: 'best',
  },
})

const { t } = useI18n()
const style = computed(() => STYLES[props.tone] || STYLES.best)
</script>
