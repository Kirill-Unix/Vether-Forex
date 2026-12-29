<template>
  <div
    v-if="open"
    ref="dialogRef"
    class="fixed inset-0 z-[60] flex touch-none items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
    role="alertdialog"
    aria-modal="true"
    :aria-label="title"
    @click.self="$emit('cancel')"
  >
    <div class="glass-card w-full max-w-sm p-5 sm:p-6">
      <div class="flex items-start gap-3">
        <span class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-vether-danger/15 text-vether-danger">
          <svg class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
          </svg>
        </span>
        <div class="min-w-0">
          <h3 class="text-lg font-bold">{{ title }}</h3>
          <p class="mt-1 break-words text-sm text-vether-text-secondary">{{ message }}</p>
        </div>
      </div>

      <div class="mt-5 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <button
          type="button"
          class="btn-secondary w-full px-4 py-2.5 text-sm sm:w-auto"
          :disabled="loading"
          data-autofocus
          @click="$emit('cancel')"
        >
          {{ cancelLabel || t('common.cancel') }}
        </button>
        <button
          type="button"
          class="w-full rounded-xl bg-vether-danger px-4 py-2.5 text-sm font-semibold text-white transition-all duration-300 hover:brightness-110 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
          :disabled="loading"
          @click="$emit('confirm')"
        >
          {{ confirmLabel || t('common.delete') }}
        </button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted } from 'vue'
import { useI18n } from '../../i18n'
import { useFocusTrap } from '../../composables/useFocusTrap'
import { useScrollLock } from '../../composables/useScrollLock'

const props = defineProps({
  open: {
    type: Boolean,
    default: false,
  },
  title: {
    type: String,
    default: '',
  },
  message: {
    type: String,
    default: '',
  },
  confirmLabel: {
    type: String,
    default: '',
  },
  cancelLabel: {
    type: String,
    default: '',
  },
  loading: {
    type: Boolean,
    default: false,
  },
})

const emit = defineEmits(['confirm', 'cancel'])
const { t } = useI18n()

const dialogRef = ref(null)

useFocusTrap(dialogRef, () => props.open)
useScrollLock(() => props.open)

const onKeydown = (event) => {
  if (event.key === 'Escape' && props.open && !props.loading) emit('cancel')
}

onMounted(() => window.addEventListener('keydown', onKeydown))
onUnmounted(() => window.removeEventListener('keydown', onKeydown))
</script>
