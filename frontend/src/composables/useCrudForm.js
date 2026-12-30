import { ref } from 'vue'
import { useI18n } from '../i18n'

export const useCrudForm = ({ createEmptyForm, toForm, save, onSaved }) => {
  const { t } = useI18n()
  const showModal = ref(false)
  const editingItem = ref(null)
  const saveError = ref('')
  const saving = ref(false)
  const form = ref(createEmptyForm())

  const resetForm = () => {
    editingItem.value = null
    saveError.value = ''
    form.value = createEmptyForm()
  }

  const openModal = () => {
    resetForm()
    showModal.value = true
  }

  const openEdit = (item) => {
    editingItem.value = item
    form.value = toForm(item)
    saveError.value = ''
    showModal.value = true
  }

  const closeModal = () => {
    showModal.value = false
    resetForm()
  }

  const submitForm = async () => {
    saveError.value = ''
    saving.value = true
    try {
      await save({ form: form.value, editingItem: editingItem.value })
      closeModal()
      onSaved?.()
    } catch {
      saveError.value = t('common.saveError')
    } finally {
      saving.value = false
    }
  }

  return {
    showModal,
    editingItem,
    saveError,
    saving,
    form,
    openModal,
    openEdit,
    closeModal,
    submitForm,
  }
}
