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

      <!-- Loading skeletons -->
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

      <!-- Load error -->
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
          @click="editNote(note)"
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

    <div
      v-if="showModal"
      class="fixed inset-0 z-50 flex touch-none items-end justify-center bg-black/50 backdrop-blur-sm sm:items-center sm:p-4"
      @click.self="closeModal"
    >
      <div
        ref="formRef"
        class="glass-card max-h-[92dvh] w-full max-w-2xl overflow-y-auto overscroll-contain rounded-b-none px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-4 sm:max-h-[90dvh] sm:rounded-2xl sm:px-8 sm:py-8"
        role="dialog"
        aria-modal="true"
        :aria-label="editingNote ? t('notes.modalEdit') : t('notes.modalAdd')"
      >
        <div class="mx-auto mb-4 h-1 w-10 rounded-full bg-vether-border sm:hidden"></div>
        <h3 class="text-xl font-bold mb-6">{{ editingNote ? t('notes.modalEdit') : t('notes.modalAdd') }}</h3>

        <form @submit.prevent="handleSubmit" class="space-y-4">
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
              {{ editingNote ? t('notes.submitUpdate') : t('notes.submitAdd') }}
            </button>
            <button type="button" @click="closeModal" class="btn-secondary w-full sm:flex-1">{{ t('notes.cancel') }}</button>
          </div>
        </form>
      </div>
    </div>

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
import { ref, onMounted, onUnmounted, computed } from 'vue'
import AppLayout from '../components/layout/AppLayout.vue'
import ConfirmDialog from '../components/common/ConfirmDialog.vue'
import EmptyState from '../components/common/EmptyState.vue'
import api from '../api'
import { useI18n } from '../i18n'
import { useToast } from '../composables/useToast'
import { useFocusTrap } from '../composables/useFocusTrap'
import { useScrollLock } from '../composables/useScrollLock'

const { t, locale } = useI18n()
const toast = useToast()

const notes = ref([])
const loading = ref(true)
const loadError = ref(false)
const showModal = ref(false)
const editingNote = ref(null)
const saveError = ref('')
const saving = ref(false)
const pendingDelete = ref(null)
const deleting = ref(false)

const createEmptyForm = () => ({
  title: '',
  content: '',
  category: '',
  tags: '',
  is_pinned: 0
})

const form = ref(createEmptyForm())
const formRef = ref(null)

useFocusTrap(formRef, () => showModal.value)
useScrollLock(() => showModal.value)

const categoryMap = {
  general: 'notes.catGeneral',
  insight: 'notes.catInsight',
  market_analysis: 'notes.catMarket',
  psychology: 'notes.catPsychology',
  strategy: 'notes.catStrategy'
}

const categoryLabel = (category) => {
  return categoryMap[category] ? t(categoryMap[category]) : category
}

const openModal = () => {
  editingNote.value = null
  form.value = createEmptyForm()
  saveError.value = ''
  showModal.value = true
}

const editNote = (note) => {
  editingNote.value = note
  form.value = { ...note, is_pinned: note.is_pinned === 1 }
  saveError.value = ''
  showModal.value = true
}

const closeModal = () => {
  showModal.value = false
  editingNote.value = null
  saveError.value = ''
  form.value = createEmptyForm()
}

const onKeydown = (event) => {
  if (event.key === 'Escape' && showModal.value && !saving.value) closeModal()
}

const noteTags = (note) => {
  return (note.tags || '')
    .split(',')
    .map((tag) => tag.trim())
    .filter(Boolean)
}

const handleSubmit = async () => {
  saveError.value = ''
  saving.value = true
  try {
    const data = {
      title: form.value.title,
      content: form.value.content,
      category: form.value.category || null,
      tags: form.value.tags || null,
      is_pinned: form.value.is_pinned ? 1 : 0
    }

    if (editingNote.value) {
      await api.put(`/notes/${editingNote.value.id}`, data)
    } else {
      await api.post('/notes/', data)
    }
    toast.success(t('common.saved'))
    closeModal()
    fetchNotes({ silent: true })
  } catch (error) {
    console.error('Failed to save note:', error)
    saveError.value = t('common.saveError')
  } finally {
    saving.value = false
  }
}

const askDelete = (note) => {
  pendingDelete.value = note
}

const cancelDelete = () => {
  if (!deleting.value) pendingDelete.value = null
}

const confirmDelete = async () => {
  if (!pendingDelete.value) return
  deleting.value = true
  try {
    await api.delete(`/notes/${pendingDelete.value.id}`)
    pendingDelete.value = null
    toast.success(t('common.deleted'))
    fetchNotes({ silent: true })
  } catch (error) {
    console.error('Failed to delete note:', error)
    toast.error(t('common.deleteError'))
  } finally {
    deleting.value = false
  }
}

const dateLocale = computed(() => (locale.value === 'ru' ? 'ru-RU' : 'en-US'))

const formatDate = (dateStr) => {
  return new Date(dateStr).toLocaleDateString(dateLocale.value, { month: 'short', day: 'numeric', year: 'numeric' })
}

const fetchNotes = async ({ silent = false } = {}) => {
  if (!silent) {
    loading.value = true
    loadError.value = false
  }
  try {
    const response = await api.get('/notes/')
    notes.value = response.data || []
  } catch (error) {
    console.error('Failed to fetch notes:', error)
    if (!silent) loadError.value = true
    else toast.error(t('common.refreshError'))
  } finally {
    if (!silent) loading.value = false
  }
}

onMounted(() => {
  fetchNotes()
  window.addEventListener('keydown', onKeydown)
})

onUnmounted(() => {
  window.removeEventListener('keydown', onKeydown)
})
</script>
