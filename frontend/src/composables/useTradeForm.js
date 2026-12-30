import { ref } from 'vue'
import api from '../api'
import { useI18n } from '../i18n'
import { useToast } from './useToast'
import { buildTradePayload, createEmptyTrade, tradeToForm } from '../utils/trade'

const TRADES_ENDPOINT = '/trades/'

export const useTradeForm = ({ onSaved }) => {
  const { t } = useI18n()
  const toast = useToast()
  const showModal = ref(false)
  const editingTrade = ref(null)
  const saveError = ref('')
  const saving = ref(false)
  const statusTouched = ref(false)
  const form = ref(createEmptyTrade())

  const openModal = () => {
    editingTrade.value = null
    saveError.value = ''
    statusTouched.value = false
    form.value = createEmptyTrade()
    showModal.value = true
  }

  const openEdit = (trade) => {
    editingTrade.value = trade
    saveError.value = ''
    statusTouched.value = false
    form.value = tradeToForm(trade)
    showModal.value = true
  }

  const closeModal = () => {
    showModal.value = false
    editingTrade.value = null
    saveError.value = ''
  }

  const touchStatus = () => {
    statusTouched.value = true
  }

  const saveTrade = async (payload) => {
    if (editingTrade.value) {
      await api.put(`/trades/${editingTrade.value.id}`, payload)
      toast.success(t('journal.saved'))
      return
    }
    await api.post(TRADES_ENDPOINT, payload)
    toast.success(t('journal.added'))
  }

  const submit = async () => {
    saveError.value = ''
    saving.value = true
    try {
      const payload = buildTradePayload({
        form: form.value,
        originalTrade: editingTrade.value,
        statusTouched: statusTouched.value,
      })
      await saveTrade(payload)
      closeModal()
      form.value = createEmptyTrade()
      onSaved?.()
    } catch {
      saveError.value = t('common.saveError')
    } finally {
      saving.value = false
    }
  }

  return {
    showModal,
    editingTrade,
    saveError,
    saving,
    form,
    openModal,
    openEdit,
    closeModal,
    touchStatus,
    submit,
  }
}
