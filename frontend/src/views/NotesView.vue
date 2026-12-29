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

      <div class="grid grid-cols-1 gap-4 sm:gap-6 md:grid-cols-2 lg:grid-cols-3">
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
              @click.stop="deleteNote(note.id)"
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

        <div v-if="notes.length === 0" class="col-span-full text-center py-12 text-vether-text-secondary">
          <p>{{ t('notes.empty') }}</p>
        </div>
      </div>
    </div>

    <div
      v-if="showModal"
      class="fixed inset-0 z-50 flex touch-none items-end justify-center bg-black/50 backdrop-blur-sm sm:items-center sm:p-4"
      @click.self="closeModal"
    >
      <div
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
            <input v-model="form.title" required class="input-field" :placeholder="t('notes.titlePh')" />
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
            <button type="submit" class="btn-primary w-full sm:flex-1">{{ editingNote ? t('notes.submitUpdate') : t('notes.submitAdd') }}</button>
            <button type="button" @click="closeModal" class="btn-secondary w-full sm:flex-1">{{ t('notes.cancel') }}</button>
          </div>
        </form>
      </div>
    </div>
  </AppLayout>
</template>

<script setup>
import { ref, onMounted, onUnmounted, computed } from 'vue'
import AppLayout from '../components/layout/AppLayout.vue'
import api from '../api'
import { useI18n } from '../i18n'

const { t, locale } = useI18n()

const notes = ref([])
const showModal = ref(false)
const editingNote = ref(null)
const saveError = ref('')

const createEmptyForm = () => ({
  title: '',
  content: '',
  category: '',
  tags: '',
  is_pinned: 0
})

const form = ref(createEmptyForm())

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
  if (event.key === 'Escape' && showModal.value) closeModal()
}

const noteTags = (note) => {
  return (note.tags || '')
    .split(',')
    .map((tag) => tag.trim())
    .filter(Boolean)
}

const handleSubmit = async () => {
  saveError.value = ''
  try {
    const data = { ...form.value, is_pinned: form.value.is_pinned ? 1 : 0 }

    if (editingNote.value) {
      await api.put(`/notes/${editingNote.value.id}`, data)
    } else {
      await api.post('/notes/', data)
    }
    closeModal()
    fetchNotes()
  } catch (error) {
    console.error('Failed to save note:', error)
    saveError.value = t('common.saveError')
  }
}

const deleteNote = async (id) => {
  if (!confirm(t('notes.deleteConfirm'))) return

  try {
    await api.delete(`/notes/${id}`)
    fetchNotes()
  } catch (error) {
    console.error('Failed to delete note:', error)
  }
}

const dateLocale = computed(() => (locale.value === 'ru' ? 'ru-RU' : 'en-US'))

const formatDate = (dateStr) => {
  return new Date(dateStr).toLocaleDateString(dateLocale.value, { month: 'short', day: 'numeric', year: 'numeric' })
}

const fetchNotes = async () => {
  try {
    const response = await api.get('/notes/')
    notes.value = response.data
  } catch (error) {
    console.error('Failed to fetch notes:', error)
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
