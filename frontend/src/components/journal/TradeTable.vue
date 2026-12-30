<template>
  <div class="glass-card hidden overflow-x-auto md:block">
    <table class="w-full min-w-[860px]">
      <thead class="bg-vether-surface/50 border-b border-vether-border">
        <tr>
          <th v-for="column in columns" :key="column.key" class="px-6 py-4 text-xs font-semibold text-vether-text-secondary uppercase tracking-wider" :class="column.className">
            {{ t(column.labelKey) }}
          </th>
        </tr>
      </thead>
      <tbody class="divide-y divide-vether-border">
        <tr v-for="trade in trades" :key="trade.id" class="hover:bg-vether-surface/30 transition-colors">
          <td class="px-6 py-4 font-semibold">{{ trade.pair }}</td>
          <td class="px-6 py-4">
            <span :class="isLong(trade) ? 'badge-success' : 'badge-danger'">
              {{ trade.direction }}
            </span>
          </td>
          <td class="px-6 py-4">{{ trade.entry_price }}</td>
          <td class="px-6 py-4">{{ trade.exit_price ?? '-' }}</td>
          <td class="px-6 py-4">
            <span :class="profitClass(trade)" class="font-semibold tabular-nums">
              {{ profitText(trade) }}
            </span>
          </td>
          <td class="px-6 py-4">
            <span :class="statusClass(trade.status)">
              {{ statusLabel(trade.status) }}
            </span>
          </td>
          <td class="px-6 py-4 text-vether-text-secondary text-sm">
            {{ formatDate(trade.entry_date) }}
          </td>
          <td class="px-6 py-4">
            <div class="flex items-center justify-end gap-1">
              <button
                type="button"
                class="inline-flex h-9 w-9 items-center justify-center rounded-lg text-vether-text-secondary transition-colors hover:bg-vether-primary/10 hover:text-vether-primary-light"
                :aria-label="t('journal.edit')"
                :title="t('journal.edit')"
                @click="emit('edit', trade)"
              >
                <svg class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                </svg>
              </button>
              <button
                type="button"
                class="inline-flex h-9 w-9 items-center justify-center rounded-lg text-vether-text-secondary transition-colors hover:bg-vether-danger/10 hover:text-vether-danger"
                :aria-label="t('common.delete')"
                :title="t('common.delete')"
                @click="emit('delete', trade)"
              >
                <svg class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                </svg>
              </button>
            </div>
          </td>
        </tr>
      </tbody>
    </table>
  </div>
</template>

<script setup>
import { useI18n } from '../../i18n'
import { formatDate as formatDateValue, formatMoney } from '../../utils/format'
import { isLongDirection, tradeStatusClass, tradeStatusLabel } from '../../utils/trade'

defineProps({
  trades: {
    type: Array,
    required: true,
  },
})

const emit = defineEmits(['edit', 'delete'])
const { t, locale } = useI18n()

const columns = [
  { key: 'pair', labelKey: 'journal.pair', className: 'text-left' },
  { key: 'direction', labelKey: 'journal.direction', className: 'text-left' },
  { key: 'entry', labelKey: 'journal.entry', className: 'text-left' },
  { key: 'exit', labelKey: 'journal.exit', className: 'text-left' },
  { key: 'pnl', labelKey: 'journal.pnl', className: 'text-left' },
  { key: 'status', labelKey: 'journal.status', className: 'text-left' },
  { key: 'date', labelKey: 'journal.date', className: 'text-left' },
  { key: 'actions', labelKey: 'journal.actions', className: 'text-right' },
]

const isLong = (trade) => isLongDirection(trade.direction)
const profitText = (trade) =>
  trade.profit_loss == null ? '-' : formatMoney(trade.profit_loss, true)
const profitClass = (trade) => {
  if (trade.profit_loss == null) return 'text-vether-text-secondary'
  return trade.profit_loss >= 0 ? 'text-vether-success' : 'text-vether-danger'
}
const statusClass = (status) => tradeStatusClass(status)
const statusLabel = (status) => tradeStatusLabel(status, t)
const formatDate = (value) =>
  formatDateValue(value, locale.value, { month: 'short', day: 'numeric', year: 'numeric' }) || '-'
</script>
