<template>
  <div
    class="fixed inset-0 z-50 flex touch-none items-end justify-center bg-black/50 backdrop-blur-sm sm:items-center sm:p-4"
    @click.self="emit('close')"
  >
    <div
      ref="dialogRef"
      class="glass-card max-h-[92dvh] w-full max-w-md overflow-y-auto overscroll-contain rounded-b-none px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-4 sm:max-h-[90dvh] sm:rounded-2xl sm:px-8 sm:py-8"
      role="dialog"
      aria-modal="true"
      :aria-label="editingSkill ? t('skills.modalEdit') : t('skills.modalAdd')"
    >
      <div class="mx-auto mb-4 h-1 w-10 rounded-full bg-vether-border sm:hidden"></div>
      <h3 class="text-xl font-bold mb-6">{{ editingSkill ? t('skills.modalEdit') : t('skills.modalAdd') }}</h3>

      <form @submit.prevent="emit('submit')" class="space-y-4">
        <div>
          <label class="block text-sm font-medium mb-2">{{ t('skills.name') }}</label>
          <input v-model="form.name" required class="input-field" :placeholder="t('skills.namePh')" data-autofocus />
        </div>

        <div>
          <label class="block text-sm font-medium mb-2">{{ t('skills.category') }}</label>
          <select v-model="form.category" class="input-field">
            <option value="technical">{{ t('skills.catTechnical') }}</option>
            <option value="psychology">{{ t('skills.catPsychology') }}</option>
            <option value="risk_management">{{ t('skills.catRisk') }}</option>
            <option value="execution">{{ t('skills.catExecution') }}</option>
            <option value="other">{{ t('skills.catOther') }}</option>
          </select>
        </div>

        <div>
          <label class="block text-sm font-medium mb-2">{{ t('skills.description') }}</label>
          <textarea v-model="form.description" rows="3" class="input-field" :placeholder="t('skills.descriptionPh')"></textarea>
        </div>

        <div>
          <label class="block text-sm font-medium mb-2">{{ t('skills.levelLabel') }}</label>
          <input v-model.number="form.level" type="number" min="1" max="10" required class="input-field" />
        </div>

        <div>
          <label class="block text-sm font-medium mb-2">{{ t('skills.progressLabel') }}</label>
          <input v-model.number="form.progress" type="number" min="0" max="100" required class="input-field" />
        </div>

        <FormError :message="saveError" />

        <div class="flex flex-col-reverse gap-3 pt-4 sm:flex-row">
          <button
            type="submit"
            :disabled="saving"
            class="btn-primary w-full disabled:cursor-not-allowed disabled:opacity-60 sm:flex-1"
          >
            {{ editingSkill ? t('skills.submitUpdate') : t('skills.submitAdd') }}
          </button>
          <button type="button" @click="emit('close')" class="btn-secondary w-full sm:flex-1">{{ t('skills.cancel') }}</button>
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
  editingSkill: {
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
