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

      <!-- Loading skeletons -->
      <template v-if="loading">
        <div class="space-y-3 md:hidden">
          <div v-for="n in 3" :key="n" class="glass-card animate-pulse p-4">
            <div class="flex items-center justify-between gap-3">
              <div class="flex items-center gap-3">
                <div class="h-10 w-10 rounded-lg bg-vether-border/50"></div>
                <div class="space-y-2">
                  <div class="h-4 w-24 rounded bg-vether-border/50"></div>
                  <div class="h-3 w-16 rounded bg-vether-border/50"></div>
                </div>
              </div>
              <div class="h-5 w-16 rounded bg-vether-border/50"></div>
            </div>
            <div class="mt-4 h-10 rounded-lg bg-vether-border/40"></div>
          </div>
        </div>
        <div class="glass-card hidden animate-pulse space-y-4 p-6 md:block">
          <div v-for="n in 4" :key="n" class="h-10 rounded-lg bg-vether-border/40"></div>
        </div>
      </template>

      <!-- Load error -->
      <div v-else-if="loadError" class="glass-card flex flex-col items-center gap-3 p-8 text-center">
        <p class="text-sm text-vether-text-secondary">{{ t('common.loadError') }}</p>
        <button type="button" class="btn-secondary px-4 py-2 text-sm" @click="fetchTrades()">
          {{ t('common.retry') }}
        </button>
      </div>

      <template v-else>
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
                  :class="trade.profit_loss == null ? 'text-vether-text-secondary' : (trade.profit_loss >= 0 ? 'text-vether-success' : 'text-vether-danger')"
                >
                  {{ trade.profit_loss == null ? '—' : formatMoney(trade.profit_loss, true) }}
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
            <div class="mt-3 flex items-center gap-2">
              <button
                type="button"
                class="inline-flex flex-1 items-center justify-center gap-2 rounded-lg border border-vether-border px-3 py-2 text-xs font-medium text-vether-text-secondary transition-colors hover:border-vether-primary/40 hover:text-vether-primary-light"
                @click="openEdit(trade)"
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
                @click="askDelete(trade)"
              >
                <svg class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                </svg>
              </button>
            </div>
          </div>
          <div v-if="trades.length === 0" class="glass-card">
            <EmptyState :title="t('journal.emptyTitle')" :description="t('journal.empty')">
              <template #icon>
                <svg class="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
                </svg>
              </template>
              <template #action>
                <button type="button" class="btn-primary px-5 py-2.5 text-sm" @click="openModal">
                  {{ t('journal.add') }}
                </button>
              </template>
            </EmptyState>
          </div>
        </div>

        <!-- Desktop: table -->
        <div v-if="trades.length" class="glass-card hidden overflow-x-auto md:block">
          <table class="w-full min-w-[860px]">
            <thead class="bg-vether-surface/50 border-b border-vether-border">
              <tr>
                <th class="px-6 py-4 text-left text-xs font-semibold text-vether-text-secondary uppercase tracking-wider">{{ t('journal.pair') }}</th>
                <th class="px-6 py-4 text-left text-xs font-semibold text-vether-text-secondary uppercase tracking-wider">{{ t('journal.direction') }}</th>
                <th class="px-6 py-4 text-left text-xs font-semibold text-vether-text-secondary uppercase tracking-wider">{{ t('journal.entry') }}</th>
                <th class="px-6 py-4 text-left text-xs font-semibold text-vether-text-secondary uppercase tracking-wider">{{ t('journal.exit') }}</th>
                <th class="px-6 py-4 text-left text-xs font-semibold text-vether-text-secondary uppercase tracking-wider">{{ t('journal.pnl') }}</th>
                <th class="px-6 py-4 text-left text-xs font-semibold text-vether-text-secondary uppercase tracking-wider">{{ t('journal.status') }}</th>
                <th class="px-6 py-4 text-left text-xs font-semibold text-vether-text-secondary uppercase tracking-wider">{{ t('journal.date') }}</th>
                <th class="px-6 py-4 text-right text-xs font-semibold text-vether-text-secondary uppercase tracking-wider">{{ t('journal.actions') }}</th>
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
                  <span :class="trade.profit_loss == null ? 'text-vether-text-secondary' : (trade.profit_loss >= 0 ? 'text-vether-success' : 'text-vether-danger')" class="font-semibold tabular-nums">
                    {{ trade.profit_loss == null ? '-' : formatMoney(trade.profit_loss, true) }}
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
                      @click="openEdit(trade)"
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
                      @click="askDelete(trade)"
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
        <div v-else class="glass-card hidden md:block">
          <EmptyState :title="t('journal.emptyTitle')" :description="t('journal.empty')">
            <template #action>
              <button type="button" class="btn-primary px-5 py-2.5 text-sm" @click="openModal">
                {{ t('journal.add') }}
              </button>
            </template>
          </EmptyState>
        </div>

        <div v-if="hasMore" class="flex justify-center">
          <button
            type="button"
            class="btn-secondary px-5 py-2.5 text-sm disabled:cursor-not-allowed disabled:opacity-60"
            :disabled="loadingMore"
            @click="loadMore"
          >
            {{ loadingMore ? t('common.loading') : t('journal.loadMore') }}
          </button>
        </div>
      </template>
    </div>

    <div
      v-if="showModal"
      class="fixed inset-0 z-50 flex touch-none items-end justify-center bg-black/50 backdrop-blur-sm sm:items-center sm:p-4"
      @click.self="closeModal"
    >
      <div
        ref="formRef"
        class="glass-card max-h-[92dvh] w-full max-w-2xl overflow-y-auto overscroll-contain rounded-b-none px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-4 sm:max-h-[90dvh] sm:rounded-2xl sm:px-8 sm:py-8"
        role="dialog"
        aria-modal="true"
        :aria-label="editingTrade ? t('journal.modalEdit') : t('journal.modalTitle')"
      >
        <div class="mx-auto mb-4 h-1 w-10 rounded-full bg-vether-border sm:hidden"></div>
        <h3 class="text-xl font-bold mb-6">{{ editingTrade ? t('journal.modalEdit') : t('journal.modalTitle') }}</h3>

        <form @submit.prevent="handleSubmit" class="space-y-4">
          <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label class="block text-sm font-medium mb-2">{{ t('journal.pair') }}</label>
              <input v-model="newTrade.pair" required class="input-field" data-autofocus />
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

          <div class="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label class="block text-sm font-medium mb-2">{{ t('journal.entryDate') }}</label>
              <input v-model="newTrade.entry_date" type="date" class="input-field font-mono [color-scheme:dark] sm:text-sm" />
            </div>
            <div>
              <label class="block text-sm font-medium mb-2">{{ t('journal.exitDate') }}</label>
              <input v-model="newTrade.exit_date" type="date" class="input-field font-mono [color-scheme:dark] sm:text-sm" />
            </div>
            <div>
              <label class="block text-sm font-medium mb-2">{{ t('journal.status') }}</label>
              <select v-model="newTrade.status" class="input-field" @change="statusTouched = true">
                <option value="open">{{ t('journal.statusOpen') }}</option>
                <option value="closed">{{ t('journal.statusClosed') }}</option>
                <option value="cancelled">{{ t('journal.statusCancelled') }}</option>
              </select>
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
            <button
              type="submit"
              :disabled="saving"
              class="btn-primary w-full disabled:cursor-not-allowed disabled:opacity-60 sm:flex-1"
            >
              {{ editingTrade ? t('journal.save') : t('journal.submit') }}
            </button>
            <button type="button" @click="closeModal" class="btn-secondary w-full sm:flex-1">{{ t('journal.cancel') }}</button>
          </div>
        </form>
      </div>
    </div>

    <ConfirmDialog
      :open="!!pendingDelete"
      :title="t('journal.deleteConfirmTitle')"
      :message="deleteConfirmText"
      :loading="deleting"
      @confirm="confirmDelete"
      @cancel="cancelDelete"
    />
  </AppLayout>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue'
import AppLayout from '../components/layout/AppLayout.vue'
import ConfirmDialog from '../components/common/ConfirmDialog.vue'
import EmptyState from '../components/common/EmptyState.vue'
import api from '../api'
import { useI18n } from '../i18n'
import { useToast } from '../composables/useToast'
import { useFocusTrap } from '../composables/useFocusTrap'
import { useScrollLock } from '../composables/useScrollLock'
import { formatDate as formatDateValue, formatMoney } from '../utils/format'

const { t, locale } = useI18n()
const toast = useToast()

const PAGE_SIZE = 50

const trades = ref([])
const loading = ref(true)
const loadError = ref(false)
const hasMore = ref(false)
const loadingMore = ref(false)
const showModal = ref(false)
const saveError = ref('')
const saving = ref(false)
const editingTrade = ref(null)
const pendingDelete = ref(null)
const deleting = ref(false)

const todayISO = () => {
  const now = new Date()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `${now.getFullYear()}-${month}-${day}`
}

const createEmptyTrade = () => ({
  pair: '',
  direction: 'LONG',
  entry_price: 0,
  exit_price: null,
  stop_loss: null,
  take_profit: null,
  lot_size: null,
  profit_loss: null,
  entry_date: todayISO(),
  exit_date: '',
  status: 'open',
  notes: ''
})

const newTrade = ref(createEmptyTrade())
const statusTouched = ref(false)

const formRef = ref(null)
useFocusTrap(formRef, () => showModal.value)
useScrollLock(() => showModal.value)

const openModal = () => {
  editingTrade.value = null
  saveError.value = ''
  statusTouched.value = false
  newTrade.value = createEmptyTrade()
  showModal.value = true
}

const openEdit = (trade) => {
  editingTrade.value = trade
  saveError.value = ''
  statusTouched.value = false
  newTrade.value = {
    pair: trade.pair || '',
    direction: trade.direction || 'LONG',
    entry_price: trade.entry_price ?? 0,
    exit_price: trade.exit_price ?? null,
    stop_loss: trade.stop_loss ?? null,
    take_profit: trade.take_profit ?? null,
    lot_size: trade.lot_size ?? null,
    profit_loss: trade.profit_loss ?? null,
    entry_date: (trade.entry_date || '').slice(0, 10),
    exit_date: (trade.exit_date || '').slice(0, 10),
    status: trade.status || 'open',
    notes: trade.notes || ''
  }
  showModal.value = true
}

const closeModal = () => {
  showModal.value = false
  editingTrade.value = null
  saveError.value = ''
}

const deleteConfirmText = computed(() =>
  t('journal.deleteConfirmText', { pair: pendingDelete.value?.pair || '' })
)

const askDelete = (trade) => {
  pendingDelete.value = trade
}

const cancelDelete = () => {
  if (!deleting.value) pendingDelete.value = null
}

const onKeydown = (event) => {
  if (event.key === 'Escape' && showModal.value && !saving.value) closeModal()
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

const handleSubmit = async () => {
  saveError.value = ''
  saving.value = true
  try {
    const exitPrice = toNumberOrNull(newTrade.value.exit_price)
    const profitLoss = toNumberOrNull(newTrade.value.profit_loss)
    // Explicit status in the form wins; otherwise closed/cancelled trades keep their
    // status on edit, and open trades auto-close once an exit price / P&L is filled.
    const autoStatus = exitPrice !== null || profitLoss !== null ? 'closed' : 'open'
    let status = newTrade.value.status
    if (!statusTouched.value) {
      if (editingTrade.value && editingTrade.value.status && editingTrade.value.status !== 'open') {
        status = editingTrade.value.status
      } else {
        status = autoStatus
      }
    }
    const outcome = profitLoss === null ? null : profitLoss > 0 ? 'win' : profitLoss < 0 ? 'loss' : 'breakeven'
    const payload = {
      pair: newTrade.value.pair,
      direction: newTrade.value.direction,
      entry_price: newTrade.value.entry_price,
      exit_price: exitPrice,
      stop_loss: toNumberOrNull(newTrade.value.stop_loss),
      take_profit: toNumberOrNull(newTrade.value.take_profit),
      lot_size: toNumberOrNull(newTrade.value.lot_size),
      profit_loss: profitLoss,
      outcome,
      status,
      notes: newTrade.value.notes
    }
    if (newTrade.value.entry_date) {
      // The date input gives YYYY-MM-DD, while the API expects a full ISO datetime
      payload.entry_date = `${newTrade.value.entry_date}T00:00:00`
    }
    if (newTrade.value.exit_date) {
      payload.exit_date = `${newTrade.value.exit_date}T00:00:00`
    }

    if (editingTrade.value) {
      await api.put(`/trades/${editingTrade.value.id}`, payload)
      toast.success(t('journal.saved'))
    } else {
      await api.post('/trades/', payload)
      toast.success(t('journal.added'))
    }
    closeModal()
    newTrade.value = createEmptyTrade()
    fetchTrades({ silent: true })
  } catch (error) {
    console.error('Failed to save trade:', error)
    saveError.value = t('common.saveError')
  } finally {
    saving.value = false
  }
}

const confirmDelete = async () => {
  if (!pendingDelete.value) return
  deleting.value = true
  try {
    await api.delete(`/trades/${pendingDelete.value.id}`)
    pendingDelete.value = null
    toast.success(t('journal.deleted'))
    fetchTrades({ silent: true })
  } catch (error) {
    console.error('Failed to delete trade:', error)
    toast.error(t('common.deleteError'))
  } finally {
    deleting.value = false
  }
}

const fetchTrades = async ({ silent = false } = {}) => {
  if (!silent) {
    loading.value = true
    loadError.value = false
  }
  try {
    // Ask for one extra row to know whether there is another page
    const response = await api.get('/trades/', { params: { skip: 0, limit: PAGE_SIZE + 1 } })
    const data = response.data || []
    hasMore.value = data.length > PAGE_SIZE
    trades.value = data.slice(0, PAGE_SIZE)
  } catch (error) {
    console.error('Failed to fetch trades:', error)
    if (!silent) loadError.value = true
    else toast.error(t('common.refreshError'))
  } finally {
    if (!silent) loading.value = false
  }
}

const loadMore = async () => {
  if (loadingMore.value || !hasMore.value) return
  loadingMore.value = true
  try {
    const response = await api.get('/trades/', {
      params: { skip: trades.value.length, limit: PAGE_SIZE + 1 }
    })
    const data = response.data || []
    hasMore.value = data.length > PAGE_SIZE
    trades.value = [...trades.value, ...data.slice(0, PAGE_SIZE)]
  } catch (error) {
    console.error('Failed to load more trades:', error)
    toast.error(t('common.loadError'))
  } finally {
    loadingMore.value = false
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
