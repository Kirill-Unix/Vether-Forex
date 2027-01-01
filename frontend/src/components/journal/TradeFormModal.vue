<template>
  <div
    class="fixed inset-0 z-50 flex touch-none items-end justify-center bg-black/50 backdrop-blur-sm sm:items-center sm:p-4"
    @click.self="requestClose"
  >
    <div
      ref="dialogRef"
      class="glass-card max-h-[92dvh] w-full max-w-2xl overflow-y-auto overscroll-contain rounded-b-none px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-4 sm:max-h-[90dvh] sm:rounded-2xl sm:px-8 sm:py-8"
      role="dialog"
      aria-modal="true"
      :aria-label="editingTrade ? t('journal.modalEdit') : t('journal.modalTitle')"
    >
      <div class="mx-auto mb-4 h-1 w-10 rounded-full bg-vether-border sm:hidden"></div>
      <h3 class="text-xl font-bold mb-6">{{ editingTrade ? t('journal.modalEdit') : t('journal.modalTitle') }}</h3>

      <form @submit.prevent="emit('submit')" class="space-y-4">
        <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label class="block text-sm font-medium mb-2">{{ t('journal.pair') }}</label>
            <input v-model="form.pair" required class="input-field" data-autofocus />
          </div>
          <div>
            <label class="block text-sm font-medium mb-2">{{ t('journal.direction') }}</label>
            <select v-model="form.direction" required class="input-field">
              <option value="LONG">LONG</option>
              <option value="SHORT">SHORT</option>
            </select>
          </div>
        </div>

        <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label class="block text-sm font-medium mb-2">{{ t('journal.entryPrice') }}</label>
            <input v-model.number="form.entry_price" type="number" step="0.00001" required class="input-field" />
          </div>
          <div>
            <label class="block text-sm font-medium mb-2">{{ t('journal.exitPrice') }}</label>
            <input v-model.number="form.exit_price" type="number" step="0.00001" class="input-field" />
          </div>
        </div>

        <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label class="block text-sm font-medium mb-2">{{ t('journal.stopLoss') }}</label>
            <input v-model.number="form.stop_loss" type="number" step="0.00001" class="input-field" />
          </div>
          <div>
            <label class="block text-sm font-medium mb-2">{{ t('journal.takeProfit') }}</label>
            <input v-model.number="form.take_profit" type="number" step="0.00001" class="input-field" />
          </div>
        </div>

        <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label class="block text-sm font-medium mb-2">{{ t('journal.lotSize') }}</label>
            <input v-model.number="form.lot_size" type="number" step="0.01" class="input-field" />
          </div>
          <div>
            <label class="block text-sm font-medium mb-2">{{ t('journal.profitLoss') }}</label>
            <input v-model.number="form.profit_loss" type="number" step="0.01" class="input-field" />
          </div>
        </div>

        <div class="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <label class="block text-sm font-medium mb-2">{{ t('journal.entryDate') }}</label>
            <input v-model="form.entry_date" type="date" class="input-field font-mono [color-scheme:dark] sm:text-sm" />
          </div>
          <div>
            <label class="block text-sm font-medium mb-2">{{ t('journal.exitDate') }}</label>
            <input v-model="form.exit_date" type="date" class="input-field font-mono [color-scheme:dark] sm:text-sm" />
          </div>
          <div>
            <label class="block text-sm font-medium mb-2">{{ t('journal.status') }}</label>
            <select v-model="form.status" class="input-field" @change="emit('status-touched')">
              <option value="open">{{ t('journal.statusOpen') }}</option>
              <option value="closed">{{ t('journal.statusClosed') }}</option>
              <option value="cancelled">{{ t('journal.statusCancelled') }}</option>
            </select>
          </div>
        </div>

        <div>
          <label class="block text-sm font-medium mb-2">{{ t('journal.notes') }}</label>
          <textarea v-model="form.notes" rows="3" class="input-field" :placeholder="t('journal.notesPh')"></textarea>
        </div>

        <FormError :message="saveError" />

        <div class="flex flex-col-reverse gap-3 pt-4 sm:flex-row">
          <button
            type="submit"
            :disabled="saving"
            class="btn-primary w-full disabled:cursor-not-allowed disabled:opacity-60 sm:flex-1"
          >
            {{ editingTrade ? t('journal.save') : t('journal.submit') }}
          </button>
          <button type="button" @click="requestClose" class="btn-secondary w-full sm:flex-1">{{ t('journal.cancel') }}</button>
        </div>
      </form>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import FormError from '../common/FormError.vue'
import { useI18n } from '../../i18n'
import { useFocusTrap } from '../../composables/useFocusTrap'
import { useScrollLock } from '../../composables/useScrollLock'

const props = defineProps({
  form: {
    type: Object,
    required: true,
  },
  editingTrade: {
    type: Object,
    default: null,
  },
  saveError: {
    type: String,
    default: '',
  },
  saving: {
    type: Boolean,
    default: false,
  },
})

const emit = defineEmits(['submit', 'close', 'status-touched'])
const { t } = useI18n()
const dialogRef = ref(null)

const requestClose = () => {
  if (!props.saving) emit('close')
}

useFocusTrap(dialogRef, () => true, requestClose)
useScrollLock(() => true)
</script>
