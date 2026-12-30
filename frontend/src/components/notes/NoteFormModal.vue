<template>
  <div
    class="fixed inset-0 z-50 flex touch-none items-end justify-center bg-black/50 backdrop-blur-sm sm:items-center sm:p-4"
    @click.self="emit('close')"
  >
    <div
      ref="dialogRef"
      class="glass-card max-h-[92dvh] w-full max-w-2xl overflow-y-auto overscroll-contain rounded-b-none px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-4 sm:max-h-[90dvh] sm:rounded-2xl sm:px-8 sm:py-8"
      role="dialog"
      aria-modal="true"
      :aria-label="editingNote ? t('notes.modalEdit') : t('notes.modalAdd')"
    >
      <div class="mx-auto mb-4 h-1 w-10 rounded-full bg-vether-border sm:hidden"></div>
      <h3 class="text-xl font-bold mb-6">{{ editingNote ? t('notes.modalEdit') : t('notes.modalAdd') }}</h3>

      <form @submit.prevent="emit('submit')" class="space-y-4">
        <div>
          <label class="block text-sm font-medium mb-2">{{ t('notes.titleLabel') }}</label>
          <input v-model="form.title" required class="input-field" :placeholder="t('notes.titlePh')" data-autofocus />
        </div>

        <div>
          <label class="block text-sm font-medium mb-2">{{ t('notes.content') }}</label>
          <textarea v-model="form.content" rows="5" required class="input-field min-h-[120px] sm:min-h-[160px]" :placeholder="t('notes.contentPh')"></textarea>
        </div>

        <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label class="block text-sm font-medium mb-2">{{ t('notes.category') }}</label>
            <select v-model="form.category" class="input-field">
              <option value="">{{ t('notes.catNone') }}</option>
              <option value="general">{{ t('notes.catGeneral') }}</option>
              <option value="insight">{{ t('notes.catInsight') }}</option>
              <option value="market_analysis">{{ t('notes.catMarket') }}</option>
              <option value="psychology">{{ t('notes.catPsychology') }}</option>
              <option value="strategy">{{ t('notes.catStrategy') }}</option>
            </select>
          </div>

          <div>
            <label class="block text-sm font-medium mb-2">{{ t('notes.tags') }}</label>
            <input v-model="form.tags" class="input-field" :placeholder="t('notes.tagsPh')" />
          </div>
        </div>

        <div class="flex items-center gap-2">
          <input v-model="form.is_pinned" type="checkbox" id="pinned" class="w-4 h-4 rounded bg-vether-surface border-vether-border" />
          <label for="pinned" class="text-sm">{{ t('notes.pin') }}</label>
        </div>

        <FormError :message="saveError" />

        <div class="flex flex-col-reverse gap-3 pt-4 sm:flex-row">
          <button
            type="submit"
            :disabled="saving"
            class="btn-primary w-full disabled:cursor-not-allowed disabled:opacity-60 sm:flex-1"
          >
            {{ editingNote ? t('notes.submitUpdate') : t('notes.submitAdd') }}
          </button>
          <button type="button" @click="emit('close')" class="btn-secondary w-full sm:flex-1">{{ t('notes.cancel') }}</button>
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
  editingNote: {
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

const emit = defineEmits(['submit', 'close'])
const { t } = useI18n()
const dialogRef = ref(null)

useFocusTrap(dialogRef, () => true, () => {
  if (!props.saving) emit('close')
})
useScrollLock(() => true)
</script>
