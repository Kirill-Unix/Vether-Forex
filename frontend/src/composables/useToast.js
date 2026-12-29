import { reactive } from 'vue'

const toasts = reactive([])
let nextId = 1

const dismiss = (id) => {
  const index = toasts.findIndex((toast) => toast.id === id)
  if (index !== -1) toasts.splice(index, 1)
}

const push = (type, message, timeout = 3200) => {
  const id = nextId++
  toasts.push({ id, type, message })
  if (timeout) setTimeout(() => dismiss(id), timeout)
  return id
}

export const useToast = () => ({
  toasts,
  dismiss,
  success: (message) => push('success', message),
  error: (message) => push('error', message),
})
