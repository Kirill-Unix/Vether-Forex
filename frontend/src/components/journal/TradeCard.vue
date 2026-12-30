<template>
  <div class="glass-card p-4">
    <div class="flex items-center justify-between gap-3">
      <div class="flex min-w-0 items-center gap-3">
        <span
          class="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-xs font-bold"
          :class="isLong ? 'bg-vether-success/20 text-vether-success' : 'bg-vether-danger/20 text-vether-danger'"
        >
          {{ isLong ? '▲' : '▼' }}
        </span>
        <div class="min-w-0">
          <p class="truncate font-semibold">{{ trade.pair }}</p>
          <p class="truncate text-xs text-vether-text-secondary">{{ formatDate(trade.entry_date) }}</p>
        </div>
      </div>
      <div class="shrink-0 text-right">
        <p
          class="font-semibold tabular-nums"
          :class="profitClass"
        >
          {{ profitText }}
        </p>
        <span :class="[statusClass, 'mt-1 px-2 py-0.5 text-[11px]']">{{ statusLabel }}</span>
      </div>
    </div>
    <div class="mt-3 grid grid-cols-3 gap-2 border-t border-vether-border/60 pt-3 text-xs">
      <div class="min-w-0">
        <p class="text-vether-text-secondary">{{ t('journal.direction') }}</p>
        <p class="mt-0.5 font-medium">{{ trade.direction }}</p>
      </div>
      <div class="min-w-0">
        <p class="text-vether-text-secondary">{{ t('journal.entry') }}</p>
        <p class="mt-0.5 truncate font-mono">{{ trade.entry_price ?? '—' }}</p>
      </div>
      <div class="min-w-0">
        <p class="text-vether-text-secondary">{{ t('journal.exit') }}</p>
        <p class="mt-0.5 truncate font-mono">{{ trade.exit_price ?? '—' }}</p>
      </div>
    </div>
    <div class="mt-3 flex items-center gap-2">
      <button
        type="button"
        class="inline-flex flex-1 items-center justify-center gap-2 rounded-lg border border-vether-border px-3 py-2 text-xs font-medium text-vether-text-secondary transition-colors hover:border-vether-primary/40 hover:text-vether-primary-light"
        @click="emit('edit', trade)"
      >
        <svg class="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
        </svg>
        {{ t('journal.edit') }}
      </button>
      <button
        type="button"
        class="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-vether-danger/15 text-vether-danger transition-colors hover:bg-vether-danger/25"
        :aria-label="t('common.delete')"
        :title="t('common.delete')"
        @click="emit('delete', trade)"
      >
        <svg class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
        </svg>
      </button>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { useI18n } from '../../i18n'
import { formatDate as formatDateValue, formatMoney } from '../../utils/format'
import { isLongDirection, tradeStatusClass, tradeStatusLabel } from '../../utils/trade'

const props = defineProps({
  trade: {
    type: Object,
    required: true,
  },
})

const emit = defineEmits(['edit', 'delete'])
const { t, locale } = useI18n()

const isLong = computed(() => isLongDirection(props.trade.direction))
const profitText = computed(() =>
  props.trade.profit_loss == null ? '—' : formatMoney(props.trade.profit_loss, true)
)
const profitClass = computed(() => {
  if (props.trade.profit_loss == null) return 'text-vether-text-secondary'
  return props.trade.profit_loss >= 0 ? 'text-vether-success' : 'text-vether-danger'
})
const statusClass = computed(() => tradeStatusClass(props.trade.status))
const statusLabel = computed(() => tradeStatusLabel(props.trade.status, t))
const formatDate = (value) =>
  formatDateValue(value, locale.value, { month: 'short', day: 'numeric', year: 'numeric' }) || '-'
</script>
