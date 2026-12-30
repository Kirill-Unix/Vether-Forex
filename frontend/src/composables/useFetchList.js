import { ref } from 'vue'
import { useI18n } from '../i18n'
import { useToast } from './useToast'

export const useFetchList = (fetchItems) => {
  const { t } = useI18n()
  const toast = useToast()
  const items = ref([])
  const loading = ref(true)
  const loadError = ref(false)

  const load = async ({ silent = false } = {}) => {
    if (!silent) {
      loading.value = true
      loadError.value = false
    }
    try {
      items.value = (await fetchItems()) || []
    } catch (error) {
      if (!silent) loadError.value = true
      else toast.error(t('common.refreshError'))
    } finally {
      if (!silent) loading.value = false
    }
  }

  return { items, loading, loadError, load }
}
