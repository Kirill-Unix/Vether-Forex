<template>
  <AppLayout>
    <div class="space-y-4 sm:space-y-6">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 class="text-xl font-bold sm:text-2xl">{{ t('notes.title') }}</h2>
          <p class="mt-1 text-sm text-vether-text-secondary sm:text-base">{{ t('notes.subtitle') }}</p>
        </div>
        <button @click="showModal = true" class="btn-primary flex items-center gap-2 whitespace-nowrap text-sm sm:text-base">
          <svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4" />
          </svg>
          {{ t('notes.add') }}
        </button>
      </div>

      <!-- Notes Grid -->
      <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <div
          v-for="note in notes"
          :key="note.id"
          class="glass-card-hover p-6 cursor-pointer"
          @click="editNote(note)"
        >
          <div class="flex items-start justify-between mb-3">
            <div class="flex-1">
              <h3 class="text-lg font-semibold mb-1">{{ note.title }}</h3>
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

          <p class="text-sm text-vether-text-secondary line-clamp-3 mb-4">
            {{ note.content }}
          </p>

          <div class="flex items-center justify-between text-xs text-vether-text-secondary">
            <span>{{ formatDate(note.created_at) }}</span>
            <button
              @click.stop="deleteNote(note.id)"
              class="text-vether-danger hover:text-vether-danger/80 transition-colors"
            >
              {{ t('notes.delete') }}
            </button>
          </div>

          <div v-if="note.tags" class="flex flex-wrap gap-1 mt-3">
            <span
              v-for="tag in note.tags.split(',')"
              :key="tag"
              class="px-2 py-0.5 text-xs rounded-full bg-vether-primary/10 text-vether-primary-light"
            >
              #{{ tag.trim() }}
            </span>
          </div>
        </div>

        <div v-if="notes.length === 0" class="col-span-full text-center py-12 text-vether-text-secondary">
          <p>{{ t('notes.empty') }}</p>
        </div>
      </div>
    </div>

    <!-- Add/Edit Note Modal -->
    <div v-if="showModal" class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm" @click.self="showModal = false">
      <div class="glass-card p-5 sm:p-8 max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        <h3 class="text-xl font-bold mb-6">{{ editingNote ? t('notes.modalEdit') : t('notes.modalAdd') }}</h3>

        <form @submit.prevent="handleSubmit" class="space-y-4">
          <div>
            <label class="block text-sm font-medium mb-2">{{ t('notes.titleLabel') }}</label>
            <input v-model="form.title" required class="input-field" :placeholder="t('notes.titlePh')" />
          </div>

          <div>
            <label class="block text-sm font-medium mb-2">{{ t('notes.content') }}</label>
            <textarea v-model="form.content" rows="8" required class="input-field" :placeholder="t('notes.contentPh')"></textarea>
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

          <div class="flex gap-3 pt-4">
            <button type="submit" class="btn-primary flex-1">{{ editingNote ? t('notes.submitUpdate') : t('notes.submitAdd') }}</button>
            <button type="button" @click="closeModal" class="btn-secondary flex-1">{{ t('notes.cancel') }}</button>
          </div>
        </form>
      </div>
    </div>
  </AppLayout>
</template>

<script setup>
import { ref, onMounted, computed } from 'vue'
import AppLayout from '../components/layout/AppLayout.vue'
import api from '../api'
import { useI18n } from '../i18n'

const { t, locale } = useI18n()

const notes = ref([])
const showModal = ref(false)
const editingNote = ref(null)
const form = ref({
  title: '',
  content: '',
  category: '',
  tags: '',
  is_pinned: 0
})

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

const editNote = (note) => {
  editingNote.value = note
  form.value = { ...note, is_pinned: note.is_pinned === 1 }
  showModal.value = true
}

const closeModal = () => {
  showModal.value = false
  editingNote.value = null
  form.value = { title: '', content: '', category: '', tags: '', is_pinned: 0 }
}

const handleSubmit = async () => {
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
})
</script>
