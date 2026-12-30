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
            <button @click="openEdit(skill)" class="btn-secondary flex-1 py-2.5 text-sm">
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

    <SkillFormModal
      v-if="showModal"
      :form="form"
      :editing-skill="editingItem"
      :save-error="saveError"
      :saving="saving"
      @submit="submitForm"
      @close="closeModal"
    />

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
import { onMounted } from 'vue'
import AppLayout from '../components/layout/AppLayout.vue'
import ConfirmDialog from '../components/common/ConfirmDialog.vue'
import EmptyState from '../components/common/EmptyState.vue'
import SkillFormModal from '../components/skills/SkillFormModal.vue'
import api from '../api'
import { useI18n } from '../i18n'
import { useToast } from '../composables/useToast'
import { useCrudForm } from '../composables/useCrudForm'
import { useDeleteConfirm } from '../composables/useDeleteConfirm'
import { useFetchList } from '../composables/useFetchList'

const SKILL_CATEGORIES = {
  technical: 'skills.catTechnical',
  psychology: 'skills.catPsychology',
  risk_management: 'skills.catRisk',
  execution: 'skills.catExecution',
  other: 'skills.catOther',
}

const DEFAULT_SKILL_CATEGORY = 'technical'
const DEFAULT_SKILL_LEVEL = 1
const DEFAULT_SKILL_PROGRESS = 0

const createEmptySkill = () => ({
  name: '',
  category: DEFAULT_SKILL_CATEGORY,
  description: '',
  level: DEFAULT_SKILL_LEVEL,
  progress: DEFAULT_SKILL_PROGRESS,
})

const skillToForm = (skill) => ({
  name: skill.name || '',
  category: skill.category || DEFAULT_SKILL_CATEGORY,
  description: skill.description || '',
  level: skill.level ?? DEFAULT_SKILL_LEVEL,
  progress: skill.progress ?? DEFAULT_SKILL_PROGRESS,
})

const buildSkillPayload = (form) => ({
  name: form.name,
  category: form.category,
  description: form.description || null,
  level: Number(form.level),
  progress: Number(form.progress),
})

const saveSkill = ({ form, editingItem }) => {
  const payload = buildSkillPayload(form)
  if (editingItem) return api.put(`/skills/${editingItem.id}`, payload)
  return api.post('/skills/', payload)
}

const { t } = useI18n()
const toast = useToast()

const { items: skills, loading, loadError, load: fetchSkills } = useFetchList(async () => {
  const response = await api.get('/skills/')
  return response.data
})

const {
  showModal,
  editingItem,
  saveError,
  saving,
  form,
  openModal,
  openEdit,
  closeModal,
  submitForm,
} = useCrudForm({
  createEmptyForm: createEmptySkill,
  toForm: skillToForm,
  save: saveSkill,
  onSaved: () => {
    toast.success(t('common.saved'))
    fetchSkills({ silent: true })
  },
})

const { pendingDelete, deleting, askDelete, cancelDelete, confirmDelete } = useDeleteConfirm({
  remove: (skill) => api.delete(`/skills/${skill.id}`),
  successMessage: () => t('common.deleted'),
  onDeleted: () => fetchSkills({ silent: true }),
})

const categoryLabel = (category) => {
  if (!category) return t('skills.general')
  const key = SKILL_CATEGORIES[category]
  return key ? t(key) : category
}

onMounted(() => {
  fetchSkills()
})
</script>
