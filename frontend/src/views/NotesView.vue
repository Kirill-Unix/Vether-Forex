<template>
  <AppLayout>
    <div class="space-y-4 sm:space-y-6">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div class="hidden min-w-0 sm:block">
          <h2 class="text-xl font-bold sm:text-2xl">{{ t('notes.title') }}</h2>
          <p class="mt-1 text-sm text-vether-text-secondary sm:text-base">{{ t('notes.subtitle') }}</p>
        </div>
        <button @click="openModal" class="btn-primary ml-auto flex items-center gap-2 whitespace-nowrap px-5 py-2.5 text-sm sm:px-6 sm:py-3 sm:text-base">
          <svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4" />
          </svg>
          {{ t('notes.add') }}
        </button>
      </div>

      <div v-if="loading" class="grid grid-cols-1 gap-4 sm:gap-6 md:grid-cols-2 lg:grid-cols-3">
        <div v-for="n in 3" :key="n" class="glass-card animate-pulse p-4 sm:p-6">
          <div class="h-5 w-2/3 rounded bg-vether-border/50"></div>
          <div class="mt-3 h-5 w-24 rounded-full bg-vether-border/50"></div>
          <div class="mt-4 space-y-2">
            <div class="h-3 w-full rounded bg-vether-border/50"></div>
            <div class="h-3 w-5/6 rounded bg-vether-border/50"></div>
            <div class="h-3 w-1/2 rounded bg-vether-border/50"></div>
          </div>
          <div class="mt-5 h-3 w-24 rounded bg-vether-border/50"></div>
        </div>
      </div>

      <div v-else-if="loadError" class="glass-card flex flex-col items-center gap-3 p-8 text-center">
        <p class="text-sm text-vether-text-secondary">{{ t('common.loadError') }}</p>
        <button type="button" class="btn-secondary px-4 py-2 text-sm" @click="fetchNotes()">
          {{ t('common.retry') }}
        </button>
      </div>

      <div v-else class="grid grid-cols-1 gap-4 sm:gap-6 md:grid-cols-2 lg:grid-cols-3">
        <div
          v-for="note in notes"
          :key="note.id"
          class="glass-card-hover cursor-pointer p-4 sm:p-6"
          @click="openEdit(note)"
        >
          <div class="flex items-start justify-between mb-3">
            <div class="min-w-0 flex-1">
              <h3 class="mb-1 break-words text-lg font-semibold">{{ note.title }}</h3>
              <div class="flex items-center gap-2 mb-3">
                <span v-if="note.category" class="badge-info text-xs">
                  {{ categoryLabel(note.category) }}
                </span>
                <span v-if="note.is_pinned" class="text-vether-warning">
                  <svg class="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                    <path d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z" />
                  </svg>
                </span>
              </div>
            </div>
          </div>

          <p class="mb-4 text-sm text-vether-text-secondary line-clamp-3 break-words">
            {{ note.content }}
          </p>

          <div class="flex items-center justify-between text-xs text-vether-text-secondary">
            <span>{{ formatDate(note.created_at) }}</span>
            <button
              @click.stop="askDelete(note)"
              class="-my-2 -mr-2 px-2 py-2 text-vether-danger transition-colors hover:text-vether-danger/80"
            >
              {{ t('notes.delete') }}
            </button>
          </div>

          <div v-if="noteTags(note).length" class="mt-3 flex flex-wrap gap-1">
            <span
              v-for="tag in noteTags(note)"
              :key="tag"
              class="px-2 py-0.5 text-xs rounded-full bg-vether-primary/10 text-vether-primary-light"
            >
              #{{ tag }}
            </span>
          </div>
        </div>

        <div v-if="notes.length === 0" class="glass-card col-span-full">
          <EmptyState :title="t('notes.emptyTitle')" :description="t('notes.empty')">
            <template #icon>
              <svg class="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
              </svg>
            </template>
            <template #action>
              <button type="button" class="btn-primary px-5 py-2.5 text-sm" @click="openModal">
                {{ t('notes.add') }}
              </button>
            </template>
          </EmptyState>
        </div>
      </div>
    </div>

    <NoteFormModal
      v-if="showModal"
      :form="form"
      :editing-note="editingItem"
      :save-error="saveError"
      :saving="saving"
      @submit="submitForm"
      @close="closeModal"
    />

    <ConfirmDialog
      :open="!!pendingDelete"
      :title="t('notes.deleteConfirm')"
      :message="pendingDelete?.title || ''"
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
import NoteFormModal from '../components/notes/NoteFormModal.vue'
import api from '../api'
import { useI18n } from '../i18n'
import { useToast } from '../composables/useToast'
import { useCrudForm } from '../composables/useCrudForm'
import { useDeleteConfirm } from '../composables/useDeleteConfirm'
import { useFetchList } from '../composables/useFetchList'
import { formatDate as formatDateValue } from '../utils/format'

const NOTE_CATEGORIES = {
  general: 'notes.catGeneral',
  insight: 'notes.catInsight',
  market_analysis: 'notes.catMarket',
  psychology: 'notes.catPsychology',
  strategy: 'notes.catStrategy',
}

const createEmptyNote = () => ({
  title: '',
  content: '',
  category: '',
  tags: '',
  is_pinned: 0,
})

const noteToForm = (note) => ({ ...note, is_pinned: note.is_pinned === 1 })

const buildNotePayload = (form) => ({
  title: form.title,
  content: form.content,
  category: form.category || null,
  tags: form.tags || null,
  is_pinned: form.is_pinned ? 1 : 0,
})

const saveNote = ({ form, editingItem }) => {
  const payload = buildNotePayload(form)
  if (editingItem) return api.put(`/notes/${editingItem.id}`, payload)
  return api.post('/notes/', payload)
}

const { t, locale } = useI18n()
const toast = useToast()

const { items: notes, loading, loadError, load: fetchNotes } = useFetchList(async () => {
  const response = await api.get('/notes/')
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
  createEmptyForm: createEmptyNote,
  toForm: noteToForm,
  save: saveNote,
  onSaved: () => {
    toast.success(t('common.saved'))
    fetchNotes({ silent: true })
  },
})

const { pendingDelete, deleting, askDelete, cancelDelete, confirmDelete } = useDeleteConfirm({
  remove: (note) => api.delete(`/notes/${note.id}`),
  successMessage: () => t('common.deleted'),
  onDeleted: () => fetchNotes({ silent: true }),
})

const categoryLabel = (category) => {
  const key = NOTE_CATEGORIES[category]
  return key ? t(key) : category
}

const noteTags = (note) =>
  (note.tags || '')
    .split(',')
    .map((tag) => tag.trim())
    .filter(Boolean)

const formatDate = (value) =>
  formatDateValue(value, locale.value, { month: 'short', day: 'numeric', year: 'numeric' })

onMounted(() => {
  fetchNotes()
})
</script>
