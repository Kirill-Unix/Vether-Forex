<template>
  <AppLayout>
    <div class="space-y-4 sm:space-y-6">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 class="text-xl font-bold sm:text-2xl">{{ t('skills.title') }}</h2>
          <p class="mt-1 text-sm text-vether-text-secondary sm:text-base">{{ t('skills.subtitle') }}</p>
        </div>
        <button @click="showModal = true" class="btn-primary flex items-center gap-2 whitespace-nowrap text-sm sm:text-base">
          <svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4" />
          </svg>
          {{ t('skills.add') }}
        </button>
      </div>

      <!-- Skills Grid -->
      <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <div v-for="skill in skills" :key="skill.id" class="glass-card-hover p-6">
          <div class="flex items-start justify-between mb-4">
            <div>
              <h3 class="text-lg font-semibold">{{ skill.name }}</h3>
              <p class="text-sm text-vether-text-secondary">{{ categoryLabel(skill.category) }}</p>
            </div>
            <div class="text-right">
              <p class="text-2xl font-bold gradient-text">{{ skill.level }}/10</p>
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

          <p v-if="skill.description" class="text-sm text-vether-text-secondary mb-4">
            {{ skill.description }}
          </p>

          <div class="flex gap-2">
            <button @click="editSkill(skill)" class="flex-1 btn-secondary text-sm py-2">
              {{ t('skills.edit') }}
            </button>
            <button @click="deleteSkill(skill.id)" class="px-3 py-2 rounded-xl bg-vether-danger/20 text-vether-danger hover:bg-vether-danger/30 transition-colors">
              <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
              </svg>
            </button>
          </div>
        </div>

        <div v-if="skills.length === 0" class="col-span-full text-center py-12 text-vether-text-secondary">
          <p>{{ t('skills.empty') }}</p>
        </div>
      </div>
    </div>

    <!-- Add/Edit Skill Modal -->
    <div v-if="showModal" class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm" @click.self="showModal = false">
      <div class="glass-card p-5 sm:p-8 max-w-md w-full max-h-[90vh] overflow-y-auto">
        <h3 class="text-xl font-bold mb-6">{{ editingSkill ? t('skills.modalEdit') : t('skills.modalAdd') }}</h3>

        <form @submit.prevent="handleSubmit" class="space-y-4">
          <div>
            <label class="block text-sm font-medium mb-2">{{ t('skills.name') }}</label>
            <input v-model="form.name" required class="input-field" :placeholder="t('skills.namePh')" />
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

          <div class="flex gap-3 pt-4">
            <button type="submit" class="btn-primary flex-1">{{ editingSkill ? t('skills.submitUpdate') : t('skills.submitAdd') }}</button>
            <button type="button" @click="closeModal" class="btn-secondary flex-1">{{ t('skills.cancel') }}</button>
          </div>
        </form>
      </div>
    </div>
  </AppLayout>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import AppLayout from '../components/layout/AppLayout.vue'
import api from '../api'
import { useI18n } from '../i18n'

const { t } = useI18n()

const skills = ref([])
const showModal = ref(false)
const editingSkill = ref(null)
const form = ref({
  name: '',
  category: 'technical',
  description: '',
  level: 1,
  progress: 0
})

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

const editSkill = (skill) => {
  editingSkill.value = skill
  form.value = { ...skill }
  showModal.value = true
}

const closeModal = () => {
  showModal.value = false
  editingSkill.value = null
  form.value = { name: '', category: 'technical', description: '', level: 1, progress: 0 }
}

const handleSubmit = async () => {
  try {
    if (editingSkill.value) {
      await api.put(`/skills/${editingSkill.value.id}`, form.value)
    } else {
      await api.post('/skills/', form.value)
    }
    closeModal()
    fetchSkills()
  } catch (error) {
    console.error('Failed to save skill:', error)
  }
}

const deleteSkill = async (id) => {
  if (!confirm(t('skills.deleteConfirm'))) return

  try {
    await api.delete(`/skills/${id}`)
    fetchSkills()
  } catch (error) {
    console.error('Failed to delete skill:', error)
  }
}

const fetchSkills = async () => {
  try {
    const response = await api.get('/skills/')
    skills.value = response.data
  } catch (error) {
    console.error('Failed to fetch skills:', error)
  }
}

onMounted(() => {
  fetchSkills()
})
</script>
