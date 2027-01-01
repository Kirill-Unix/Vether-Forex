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

      <div v-else-if="loadError" class="glass-card flex flex-col items-center gap-3 p-8 text-center">
        <p class="text-sm text-vether-text-secondary">{{ t('common.loadError') }}</p>
        <button type="button" class="btn-secondary px-4 py-2 text-sm" @click="fetchTrades()">
          {{ t('common.retry') }}
        </button>
      </div>

      <template v-else>
        <div class="space-y-3 md:hidden">
          <TradeCard
            v-for="trade in trades"
            :key="trade.id"
            :trade="trade"
            @edit="openEdit"
            @delete="askDelete"
          />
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

        <TradeTable v-if="trades.length" :trades="trades" @edit="openEdit" @delete="askDelete" />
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

    <TradeFormModal
      v-if="showModal"
      :form="form"
      :editing-trade="editingTrade"
      :save-error="saveError"
      :saving="saving"
      @submit="submit"
      @close="closeModal"
      @status-touched="touchStatus"
    />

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
import { computed, onMounted } from 'vue'
import AppLayout from '../components/layout/AppLayout.vue'
import ConfirmDialog from '../components/common/ConfirmDialog.vue'
import EmptyState from '../components/common/EmptyState.vue'
import TradeCard from '../components/journal/TradeCard.vue'
import TradeFormModal from '../components/journal/TradeFormModal.vue'
import TradeTable from '../components/journal/TradeTable.vue'
import { useI18n } from '../i18n'
import { useDeleteConfirm } from '../composables/useDeleteConfirm'
import { useTradeForm } from '../composables/useTradeForm'
import { useTrades } from '../composables/useTrades'

const { t } = useI18n()
const {
  trades,
  loading,
  loadError,
  hasMore,
  loadingMore,
  fetchTrades,
  loadMore,
  deleteTrade,
} = useTrades()

const {
  showModal,
  editingTrade,
  saveError,
  saving,
  form,
  openModal,
  openEdit,
  closeModal,
  touchStatus,
  submit,
} = useTradeForm({
  onSaved: () => fetchTrades({ silent: true }),
})

const { pendingDelete, deleting, askDelete, cancelDelete, confirmDelete } = useDeleteConfirm({
  remove: deleteTrade,
  successMessage: () => t('journal.deleted'),
  onDeleted: () => fetchTrades({ silent: true }),
})

const deleteConfirmText = computed(() =>
  t('journal.deleteConfirmText', { pair: pendingDelete.value?.pair || '' })
)

onMounted(() => {
  fetchTrades()
})
</script>
