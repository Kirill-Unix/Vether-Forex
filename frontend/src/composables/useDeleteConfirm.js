import { ref } from 'vue'
import { useI18n } from '../i18n'
import { useToast } from './useToast'

export const useDeleteConfirm = ({ remove, successMessage, onDeleted }) => {
  const { t } = useI18n()
  const toast = useToast()
  const pendingDelete = ref(null)
  const deleting = ref(false)

  const askDelete = (item) => {
    pendingDelete.value = item
  }

  const cancelDelete = () => {
    if (!deleting.value) pendingDelete.value = null
  }

  const confirmDelete = async () => {
    if (!pendingDelete.value) return
    deleting.value = true
    try {
      await remove(pendingDelete.value)
      pendingDelete.value = null
      toast.success(successMessage())
      onDeleted?.()
    } catch (error) {
      toast.error(t('common.deleteError'))
    } finally {
      deleting.value = false
    }
  }

  return { pendingDelete, deleting, askDelete, cancelDelete, confirmDelete }
}
