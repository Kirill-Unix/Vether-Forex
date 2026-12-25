<template>
  <AppLayout>
    <div class="space-y-6">
      <div class="flex items-center justify-between">
        <div>
          <h2 class="text-2xl font-bold">Trading Journal</h2>
          <p class="text-vether-text-secondary mt-1">Track and analyze your trades</p>
        </div>
        <button @click="showModal = true" class="btn-primary flex items-center gap-2">
          <svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4" />
          </svg>
          Add Trade
        </button>
      </div>

      <!-- Trades List -->
      <div class="glass-card overflow-hidden">
        <table class="w-full">
          <thead class="bg-vether-surface/50 border-b border-vether-border">
            <tr>
              <th class="px-6 py-4 text-left text-xs font-semibold text-vether-text-secondary uppercase tracking-wider">Pair</th>
              <th class="px-6 py-4 text-left text-xs font-semibold text-vether-text-secondary uppercase tracking-wider">Direction</th>
              <th class="px-6 py-4 text-left text-xs font-semibold text-vether-text-secondary uppercase tracking-wider">Entry</th>
              <th class="px-6 py-4 text-left text-xs font-semibold text-vether-text-secondary uppercase tracking-wider">Exit</th>
              <th class="px-6 py-4 text-left text-xs font-semibold text-vether-text-secondary uppercase tracking-wider">P&L</th>
              <th class="px-6 py-4 text-left text-xs font-semibold text-vether-text-secondary uppercase tracking-wider">Status</th>
              <th class="px-6 py-4 text-left text-xs font-semibold text-vether-text-secondary uppercase tracking-wider">Date</th>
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
                  {{ trade.status }}
                </span>
              </td>
              <td class="px-6 py-4 text-vether-text-secondary text-sm">
                {{ formatDate(trade.entry_date) }}
              </td>
            </tr>
            <tr v-if="trades.length === 0">
              <td colspan="7" class="px-6 py-12 text-center text-vether-text-secondary">
                No trades yet. Click "Add Trade" to get started!
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- Add Trade Modal -->
    <div v-if="showModal" class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm" @click.self="showModal = false">
      <div class="glass-card p-8 max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        <h3 class="text-xl font-bold mb-6">Add New Trade</h3>
        
        <form @submit.prevent="handleAddTrade" class="space-y-4">
          <div class="grid grid-cols-2 gap-4">
            <div>
              <label class="block text-sm font-medium mb-2">Pair</label>
              <input v-model="newTrade.pair" required class="input-field" placeholder="EUR/USD" />
            </div>
            <div>
              <label class="block text-sm font-medium mb-2">Direction</label>
              <select v-model="newTrade.direction" required class="input-field">
                <option value="LONG">LONG</option>
                <option value="SHORT">SHORT</option>
              </select>
            </div>
          </div>

          <div class="grid grid-cols-2 gap-4">
            <div>
              <label class="block text-sm font-medium mb-2">Entry Price</label>
              <input v-model.number="newTrade.entry_price" type="number" step="0.00001" required class="input-field" />
            </div>
            <div>
              <label class="block text-sm font-medium mb-2">Exit Price</label>
              <input v-model.number="newTrade.exit_price" type="number" step="0.00001" class="input-field" />
            </div>
          </div>

          <div class="grid grid-cols-2 gap-4">
            <div>
              <label class="block text-sm font-medium mb-2">Stop Loss</label>
              <input v-model.number="newTrade.stop_loss" type="number" step="0.00001" class="input-field" />
            </div>
            <div>
              <label class="block text-sm font-medium mb-2">Take Profit</label>
              <input v-model.number="newTrade.take_profit" type="number" step="0.00001" class="input-field" />
            </div>
          </div>

          <div class="grid grid-cols-2 gap-4">
            <div>
              <label class="block text-sm font-medium mb-2">Lot Size</label>
              <input v-model.number="newTrade.lot_size" type="number" step="0.01" class="input-field" />
            </div>
            <div>
              <label class="block text-sm font-medium mb-2">Profit/Loss ($)</label>
              <input v-model.number="newTrade.profit_loss" type="number" step="0.01" class="input-field" />
            </div>
          </div>

          <div>
            <label class="block text-sm font-medium mb-2">Notes</label>
            <textarea v-model="newTrade.notes" rows="3" class="input-field" placeholder="Trade notes..."></textarea>
          </div>

          <div class="flex gap-3 pt-4">
            <button type="submit" class="btn-primary flex-1">Add Trade</button>
            <button type="button" @click="showModal = false" class="btn-secondary flex-1">Cancel</button>
          </div>
        </form>
      </div>
    </div>
  </AppLayout>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import AppLayout from '../components/layout/AppLayout.vue'
import api from '../api'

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

const formatDate = (dateStr) => {
  if (!dateStr) return '-'
  return new Date(dateStr).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
}

const handleAddTrade = async () => {
  try {
    await api.post('/trades/', newTrade.value)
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
