<template>
  <AppLayout>
    <div class="space-y-4 sm:space-y-6">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div class="hidden min-w-0 sm:block">
          <h2 class="text-xl font-bold sm:text-2xl">{{ t('skills.title') }}</h2>
          <p class="mt-1 text-sm text-vether-text-secondary sm:text-base">{{ t('skills.subtitle') }}</p>
        </div>
        <button @click="openModal" class="btn-primary ml-auto flex items-center gap-2 whitespace-nowrap px-5 py-2.5 text-sm sm:px-6 sm:py-3 sm:text-base">
          <svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4" />
          </svg>
          {{ t('skills.add') }}
        </button>
      </div>

      <!-- Loading skeletons -->
      <div v-if="loading" class="grid grid-cols-1 gap-4 sm:gap-6 md:grid-cols-2 lg:grid-cols-3">
        <div v-for="n in 3" :key="n" class="glass-card animate-pulse p-4 sm:p-6">
          <div class="flex items-start justify-between gap-3">
            <div class="w-full space-y-2">
              <div class="h-5 w-2/3 rounded bg-vether-border/50"></div>
              <div class="h-3 w-1/3 rounded bg-vether-border/50"></div>
            </div>
            <div class="h-7 w-12 shrink-0 rounded bg-vether-border/50"></div>
          </div>
          <div class="mt-5 h-2 w-full rounded-full bg-vether-border/50"></div>
          <div class="mt-5 h-10 w-full rounded-xl bg-vether-border/40"></div>
        </div>
      </div>

      <!-- Load error -->
      <div v-else-if="loadError" class="glass-card flex flex-col items-center gap-3 p-8 text-center">
        <p class="text-sm text-vether-text-secondary">{{ t('common.loadError') }}</p>
        <button type="button" class="btn-secondary px-4 py-2 text-sm" @click="fetchSkills()">
          {{ t('common.retry') }}
        </button>
      </div>

      <div v-else class="grid grid-cols-1 gap-4 sm:gap-6 md:grid-cols-2 lg:grid-cols-3">
        <div v-for="skill in skills" :key="skill.id" class="glass-card-hover p-4 sm:p-6">
          <div class="mb-4 flex items-start justify-between gap-3">
            <div class="min-w-0">
              <h3 class="break-words text-lg font-semibold">{{ skill.name }}</h3>
              <p class="break-words text-sm text-vether-text-secondary">{{ categoryLabel(skill.category) }}</p>
            </div>
            <div class="shrink-0 text-right">
              <p class="gradient-text text-xl font-bold sm:text-2xl">{{ skill.level }}/10</p>
            </div>
          </div>

          <div class="mb-4">
            <div class="flex items-center justify-between text-sm mb-2">
              <span class="text-vether-text-secondary">{{ t('skills.progress') }}</span>
              <span class="font-semibold">{{ skill.progress }}%</span>
            </div>
            <div class="h-2 bg-vether-surface rounded-full overflow-hidden">
              <div
                class="h-full bg-gradient-to-r from-vether-primary to-vether-primary-light transition-all duration-500"
                :style="{ width: `${skill.progress}%` }"
              ></div>
            </div>
          </div>

          <p v-if="skill.description" class="mb-4 break-words text-sm text-vether-text-secondary">
            {{ skill.description }}
          </p>

          <div class="flex gap-2">
            <button @click="editSkill(skill)" class="btn-secondary flex-1 py-2.5 text-sm">
              {{ t('skills.edit') }}
            </button>
            <button
              @click="askDelete(skill)"
              class="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-vether-danger/20 text-vether-danger transition-colors hover:bg-vether-danger/30"
              :aria-label="t('skills.delete')"
              :title="t('skills.delete')"
            >
              <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
              </svg>
            </button>
          </div>
        </div>

        <div v-if="skills.length === 0" class="glass-card col-span-full">
          <EmptyState :title="t('skills.emptyTitle')" :description="t('skills.empty')">
            <template #icon>
              <svg class="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
              </svg>
            </template>
            <template #action>
              <button type="button" class="btn-primary px-5 py-2.5 text-sm" @click="openModal">
                {{ t('skills.add') }}
              </button>
            </template>
          </EmptyState>
        </div>
      </div>
    </div>

    <div
      v-if="showModal"
      class="fixed inset-0 z-50 flex touch-none items-end justify-center bg-black/50 backdrop-blur-sm sm:items-center sm:p-4"
      @click.self="closeModal"
    >
      <div
        ref="formRef"
        class="glass-card max-h-[92dvh] w-full max-w-md overflow-y-auto overscroll-contain rounded-b-none px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-4 sm:max-h-[90dvh] sm:rounded-2xl sm:px-8 sm:py-8"
        role="dialog"
        aria-modal="true"
        :aria-label="editingSkill ? t('skills.modalEdit') : t('skills.modalAdd')"
      >
        <div class="mx-auto mb-4 h-1 w-10 rounded-full bg-vether-border sm:hidden"></div>
        <h3 class="text-xl font-bold mb-6">{{ editingSkill ? t('skills.modalEdit') : t('skills.modalAdd') }}</h3>

        <form @submit.prevent="handleSubmit" class="space-y-4">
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
              {{ editingSkill ? t('skills.submitUpdate') : t('skills.submitAdd') }}
            </button>
            <button type="button" @click="closeModal" class="btn-secondary w-full sm:flex-1">{{ t('skills.cancel') }}</button>
          </div>
        </form>
      </div>
    </div>

    <ConfirmDialog
      :open="!!pendingDelete"
      :title="t('skills.deleteConfirm')"
      :message="pendingDelete?.name || ''"
      :loading="deleting"
      @confirm="confirmDelete"
      @cancel="cancelDelete"
    />
  </AppLayout>
</template>

<script setup>
import { ref, onMounted, onUnmounted } from 'vue'
import AppLayout from '../components/layout/AppLayout.vue'
import ConfirmDialog from '../components/common/ConfirmDialog.vue'
import EmptyState from '../components/common/EmptyState.vue'
import api from '../api'
import { useI18n } from '../i18n'
import { useToast } from '../composables/useToast'
import { useFocusTrap } from '../composables/useFocusTrap'
import { useScrollLock } from '../composables/useScrollLock'

const { t } = useI18n()
const toast = useToast()

const skills = ref([])
const loading = ref(true)
const loadError = ref(false)
const showModal = ref(false)
const editingSkill = ref(null)
const saveError = ref('')
const saving = ref(false)
const pendingDelete = ref(null)
const deleting = ref(false)

const createEmptySkill = () => ({
  name: '',
  category: 'technical',
  description: '',
  level: 1,
  progress: 0
})

const form = ref(createEmptySkill())
const formRef = ref(null)

useFocusTrap(formRef, () => showModal.value)
useScrollLock(() => showModal.value)

const categoryMap = {
  technical: 'skills.catTechnical',
  psychology: 'skills.catPsychology',
  risk_management: 'skills.catRisk',
  execution: 'skills.catExecution',
  other: 'skills.catOther'
}

const categoryLabel = (category) => {
  if (!category) return t('skills.general')
  return categoryMap[category] ? t(categoryMap[category]) : category
}

const openModal = () => {
  editingSkill.value = null
  form.value = createEmptySkill()
  saveError.value = ''
  showModal.value = true
}

const editSkill = (skill) => {
  editingSkill.value = skill
  form.value = {
    name: skill.name || '',
    category: skill.category || 'technical',
    description: skill.description || '',
    level: skill.level ?? 1,
    progress: skill.progress ?? 0
  }
  saveError.value = ''
  showModal.value = true
}

const closeModal = () => {
  showModal.value = false
  editingSkill.value = null
  saveError.value = ''
  form.value = createEmptySkill()
}

const onKeydown = (event) => {
  if (event.key === 'Escape' && showModal.value && !saving.value) closeModal()
}

const handleSubmit = async () => {
  saveError.value = ''
  saving.value = true
  try {
    const data = {
      name: form.value.name,
      category: form.value.category,
      description: form.value.description || null,
      level: Number(form.value.level),
      progress: Number(form.value.progress)
    }
    if (editingSkill.value) {
      await api.put(`/skills/${editingSkill.value.id}`, data)
    } else {
      await api.post('/skills/', data)
    }
    toast.success(t('common.saved'))
    closeModal()
    fetchSkills({ silent: true })
  } catch (error) {
    console.error('Failed to save skill:', error)
    saveError.value = t('common.saveError')
  } finally {
    saving.value = false
  }
}

const askDelete = (skill) => {
  pendingDelete.value = skill
}

const cancelDelete = () => {
  if (!deleting.value) pendingDelete.value = null
}

const confirmDelete = async () => {
  if (!pendingDelete.value) return
  deleting.value = true
  try {
    await api.delete(`/skills/${pendingDelete.value.id}`)
    pendingDelete.value = null
    toast.success(t('common.deleted'))
    fetchSkills({ silent: true })
  } catch (error) {
    console.error('Failed to delete skill:', error)
    toast.error(t('common.deleteError'))
  } finally {
    deleting.value = false
  }
}

const fetchSkills = async ({ silent = false } = {}) => {
  if (!silent) {
    loading.value = true
    loadError.value = false
  }
  try {
    const response = await api.get('/skills/')
    skills.value = response.data || []
  } catch (error) {
    console.error('Failed to fetch skills:', error)
    if (!silent) loadError.value = true
    else toast.error(t('common.refreshError'))
  } finally {
    if (!silent) loading.value = false
  }
}

onMounted(() => {
  fetchSkills()
  window.addEventListener('keydown', onKeydown)
})

onUnmounted(() => {
  window.removeEventListener('keydown', onKeydown)
})
</script>
