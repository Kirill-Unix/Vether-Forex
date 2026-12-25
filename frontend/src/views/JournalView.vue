<template>
  <AppLayout>
    <div class="space-y-4 sm:space-y-6">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 class="text-xl font-bold sm:text-2xl">{{ t('journal.title') }}</h2>
          <p class="mt-1 text-sm text-vether-text-secondary sm:text-base">{{ t('journal.subtitle') }}</p>
        </div>
        <button @click="showModal = true" class="btn-primary flex items-center gap-2 whitespace-nowrap text-sm sm:text-base">
          <svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4" />
          </svg>
          {{ t('journal.add') }}
        </button>
      </div>

      <!-- Trades List -->
      <div class="glass-card overflow-x-auto">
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
              <td class="px-6 py-4">{{ trade.exit_price || '-' }}</td>
              <td class="px-6 py-4">
                <span :class="(trade.profit_loss || 0) >= 0 ? 'text-vether-success' : 'text-vether-danger'" class="font-semibold">
                  {{ trade.profit_loss ? `$${trade.profit_loss}` : '-' }}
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

    <!-- Add Trade Modal -->
    <div v-if="showModal" class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm" @click.self="showModal = false">
      <div class="glass-card p-5 sm:p-8 max-w-2xl w-full max-h-[90vh] overflow-y-auto">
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

          <div class="flex gap-3 pt-4">
            <button type="submit" class="btn-primary flex-1">{{ t('journal.submit') }}</button>
            <button type="button" @click="showModal = false" class="btn-secondary flex-1">{{ t('journal.cancel') }}</button>
          </div>
        </form>
      </div>
    </div>
  </AppLayout>
</template>

<script setup>
import { ref, onMounted, computed } from 'vue'
import AppLayout from '../components/layout/AppLayout.vue'
import api from '../api'
import { useI18n } from '../i18n'

const { t, locale } = useI18n()

const trades = ref([])
const showModal = ref(false)
const newTrade = ref({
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

const dateLocale = computed(() => (locale.value === 'ru' ? 'ru-RU' : 'en-US'))

const formatDate = (dateStr) => {
  if (!dateStr) return '-'
  return new Date(dateStr).toLocaleDateString(dateLocale.value, { month: 'short', day: 'numeric', year: 'numeric' })
}

const toNumberOrNull = (value) => {
  if (value === '' || value === null || value === undefined) return null
  const num = Number(value)
  return Number.isFinite(num) ? num : null
}

const handleAddTrade = async () => {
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
    showModal.value = false
    newTrade.value = { pair: '', direction: 'LONG', entry_price: 0, exit_price: null, stop_loss: null, take_profit: null, lot_size: null, profit_loss: null, notes: '' }
    fetchTrades()
  } catch (error) {
    console.error('Failed to add trade:', error)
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
})
</script>
