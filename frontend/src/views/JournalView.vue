<template>
  <AppLayout>
    <div class="space-y-4 sm:space-y-6">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div class="hidden min-w-0 sm:block">
          <h2 class="text-xl font-bold sm:text-2xl">{{ t('journal.title') }}</h2>
          <p class="mt-1 text-sm text-vether-text-secondary sm:text-base">{{ t('journal.subtitle') }}</p>
        </div>
        <button @click="openModal" class="btn-primary ml-auto flex items-center gap-2 whitespace-nowrap px-5 py-2.5 text-sm sm:px-6 sm:py-3 sm:text-base">
          <svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4" />
          </svg>
          {{ t('journal.add') }}
        </button>
      </div>

      <!-- Mobile: card list -->
      <div class="space-y-3 md:hidden">
        <div v-for="trade in trades" :key="trade.id" class="glass-card p-4">
          <div class="flex items-center justify-between gap-3">
            <div class="flex min-w-0 items-center gap-3">
              <span
                class="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-xs font-bold"
                :class="trade.direction === 'LONG' ? 'bg-vether-success/20 text-vether-success' : 'bg-vether-danger/20 text-vether-danger'"
              >
                {{ trade.direction === 'LONG' ? '▲' : '▼' }}
              </span>
              <div class="min-w-0">
                <p class="truncate font-semibold">{{ trade.pair }}</p>
                <p class="truncate text-xs text-vether-text-secondary">{{ formatDate(trade.entry_date) }}</p>
              </div>
            </div>
            <div class="shrink-0 text-right">
              <p
                class="font-semibold tabular-nums"
                :class="(trade.profit_loss || 0) >= 0 ? 'text-vether-success' : 'text-vether-danger'"
              >
                {{ trade.profit_loss ? formatMoney(trade.profit_loss, true) : '—' }}
              </p>
              <span :class="[statusClass(trade.status), 'mt-1 px-2 py-0.5 text-[11px]']">{{ statusLabel(trade.status) }}</span>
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
        </div>
        <div v-if="trades.length === 0" class="glass-card p-8 text-center text-sm text-vether-text-secondary">
          {{ t('journal.empty') }}
        </div>
      </div>

      <!-- Desktop: table -->
      <div class="glass-card hidden overflow-x-auto md:block">
        <table class="w-full min-w-[760px]">
          <thead class="bg-vether-surface/50 border-b border-vether-border">
            <tr>
              <th class="px-6 py-4 text-left text-xs font-semibold text-vether-text-secondary uppercase tracking-wider">{{ t('journal.pair') }}</th>
              <th class="px-6 py-4 text-left text-xs font-semibold text-vether-text-secondary uppercase tracking-wider">{{ t('journal.direction') }}</th>
              <th class="px-6 py-4 text-left text-xs font-semibold text-vether-text-secondary uppercase tracking-wider">{{ t('journal.entry') }}</th>
              <th class="px-6 py-4 text-left text-xs font-semibold text-vether-text-secondary uppercase tracking-wider">{{ t('journal.exit') }}</th>
              <th class="px-6 py-4 text-left text-xs font-semibold text-vether-text-secondary uppercase tracking-wider">{{ t('journal.pnl') }}</th>
              <th class="px-6 py-4 text-left text-xs font-semibold text-vether-text-secondary uppercase tracking-wider">{{ t('journal.status') }}</th>
              <th class="px-6 py-4 text-left text-xs font-semibold text-vether-text-secondary uppercase tracking-wider">{{ t('journal.date') }}</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-vether-border">
            <tr v-for="trade in trades" :key="trade.id" class="hover:bg-vether-surface/30 transition-colors">
              <td class="px-6 py-4 font-semibold">{{ trade.pair }}</td>
              <td class="px-6 py-4">
                <span :class="trade.direction === 'LONG' ? 'badge-success' : 'badge-danger'">
                  {{ trade.direction }}
                </span>
              </td>
              <td class="px-6 py-4">{{ trade.entry_price }}</td>
              <td class="px-6 py-4">{{ trade.exit_price ?? '-' }}</td>
              <td class="px-6 py-4">
                <span :class="(trade.profit_loss || 0) >= 0 ? 'text-vether-success' : 'text-vether-danger'" class="font-semibold tabular-nums">
                  {{ trade.profit_loss ? formatMoney(trade.profit_loss, true) : '-' }}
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
            </tr>
            <tr v-if="trades.length === 0">
              <td colspan="7" class="px-6 py-12 text-center text-vether-text-secondary">
                {{ t('journal.empty') }}
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <div
      v-if="showModal"
      class="fixed inset-0 z-50 flex touch-none items-end justify-center bg-black/50 backdrop-blur-sm sm:items-center sm:p-4"
      @click.self="closeModal"
    >
      <div
        class="glass-card max-h-[92dvh] w-full max-w-2xl overflow-y-auto overscroll-contain rounded-b-none px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-4 sm:max-h-[90dvh] sm:rounded-2xl sm:px-8 sm:py-8"
        role="dialog"
        aria-modal="true"
        :aria-label="t('journal.modalTitle')"
      >
        <div class="mx-auto mb-4 h-1 w-10 rounded-full bg-vether-border sm:hidden"></div>
        <h3 class="text-xl font-bold mb-6">{{ t('journal.modalTitle') }}</h3>

        <form @submit.prevent="handleAddTrade" class="space-y-4">
          <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label class="block text-sm font-medium mb-2">{{ t('journal.pair') }}</label>
              <input v-model="newTrade.pair" required class="input-field" />
            </div>
            <div>
              <label class="block text-sm font-medium mb-2">{{ t('journal.direction') }}</label>
              <select v-model="newTrade.direction" required class="input-field">
                <option value="LONG">LONG</option>
                <option value="SHORT">SHORT</option>
              </select>
            </div>
          </div>

          <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label class="block text-sm font-medium mb-2">{{ t('journal.entryPrice') }}</label>
              <input v-model.number="newTrade.entry_price" type="number" step="0.00001" required class="input-field" />
            </div>
            <div>
              <label class="block text-sm font-medium mb-2">{{ t('journal.exitPrice') }}</label>
              <input v-model.number="newTrade.exit_price" type="number" step="0.00001" class="input-field" />
            </div>
          </div>

          <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label class="block text-sm font-medium mb-2">{{ t('journal.stopLoss') }}</label>
              <input v-model.number="newTrade.stop_loss" type="number" step="0.00001" class="input-field" />
            </div>
            <div>
              <label class="block text-sm font-medium mb-2">{{ t('journal.takeProfit') }}</label>
              <input v-model.number="newTrade.take_profit" type="number" step="0.00001" class="input-field" />
            </div>
          </div>

          <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label class="block text-sm font-medium mb-2">{{ t('journal.lotSize') }}</label>
              <input v-model.number="newTrade.lot_size" type="number" step="0.01" class="input-field" />
            </div>
            <div>
              <label class="block text-sm font-medium mb-2">{{ t('journal.profitLoss') }}</label>
              <input v-model.number="newTrade.profit_loss" type="number" step="0.01" class="input-field" />
            </div>
          </div>

          <div>
            <label class="block text-sm font-medium mb-2">{{ t('journal.notes') }}</label>
            <textarea v-model="newTrade.notes" rows="3" class="input-field" :placeholder="t('journal.notesPh')"></textarea>
          </div>

          <div
            v-if="saveError"
            class="rounded-xl border border-vether-accent/40 bg-vether-accent/10 px-4 py-3 text-sm text-vether-accent"
          >
            {{ saveError }}
          </div>

          <div class="flex flex-col-reverse gap-3 pt-4 sm:flex-row">
            <button type="submit" class="btn-primary w-full sm:flex-1">{{ t('journal.submit') }}</button>
            <button type="button" @click="closeModal" class="btn-secondary w-full sm:flex-1">{{ t('journal.cancel') }}</button>
          </div>
        </form>
      </div>
    </div>
  </AppLayout>
</template>

<script setup>
import { ref, onMounted, onUnmounted } from 'vue'
import AppLayout from '../components/layout/AppLayout.vue'
import api from '../api'
import { useI18n } from '../i18n'
import { formatDate as formatDateValue, formatMoney } from '../utils/format'

const { t, locale } = useI18n()

const trades = ref([])
const showModal = ref(false)
const saveError = ref('')

const createEmptyTrade = () => ({
  pair: '',
  direction: 'LONG',
  entry_price: 0,
  exit_price: null,
  stop_loss: null,
  take_profit: null,
  lot_size: null,
  profit_loss: null,
  notes: ''
})

const newTrade = ref(createEmptyTrade())

const openModal = () => {
  saveError.value = ''
  newTrade.value = createEmptyTrade()
  showModal.value = true
}

const closeModal = () => {
  showModal.value = false
  saveError.value = ''
}

const onKeydown = (event) => {
  if (event.key === 'Escape' && showModal.value) closeModal()
}

const statusClass = (status) => {
  const classes = {
    open: 'badge-info',
    closed: 'badge-success',
    cancelled: 'badge-danger'
  }
  return classes[status] || 'badge-info'
}

const statusLabel = (status) => {
  if (status === 'open') return t('journal.statusOpen')
  if (status === 'closed') return t('journal.statusClosed')
  if (status === 'cancelled') return t('journal.statusCancelled')
  return status
}

const formatDate = (value) =>
  formatDateValue(value, locale.value, { month: 'short', day: 'numeric', year: 'numeric' }) || '-'

const toNumberOrNull = (value) => {
  if (value === '' || value === null || value === undefined) return null
  const num = Number(value)
  return Number.isFinite(num) ? num : null
}

const handleAddTrade = async () => {
  saveError.value = ''
  try {
    const exitPrice = toNumberOrNull(newTrade.value.exit_price)
    const profitLoss = toNumberOrNull(newTrade.value.profit_loss)
    const payload = {
      pair: newTrade.value.pair,
      direction: newTrade.value.direction,
      entry_price: newTrade.value.entry_price,
      exit_price: exitPrice,
      stop_loss: toNumberOrNull(newTrade.value.stop_loss),
      take_profit: toNumberOrNull(newTrade.value.take_profit),
      lot_size: toNumberOrNull(newTrade.value.lot_size),
      profit_loss: profitLoss,
      notes: newTrade.value.notes,
      status: exitPrice !== null || profitLoss !== null ? 'closed' : 'open'
    }
    await api.post('/trades/', payload)
    closeModal()
    newTrade.value = createEmptyTrade()
    fetchTrades()
  } catch (error) {
    console.error('Failed to add trade:', error)
    saveError.value = t('common.saveError')
  }
}

const fetchTrades = async () => {
  try {
    const response = await api.get('/trades/')
    trades.value = response.data
  } catch (error) {
    console.error('Failed to fetch trades:', error)
  }
}

onMounted(() => {
  fetchTrades()
  window.addEventListener('keydown', onKeydown)
})

onUnmounted(() => {
  window.removeEventListener('keydown', onKeydown)
})
</script>
