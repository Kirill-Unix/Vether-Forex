import { reactive } from 'vue'

export const DEFAULT_TOAST_TIMEOUT_MS = 3200

const toasts = reactive([])
const timers = new Map()
let nextId = 1

const dismiss = (id) => {
  const timer = timers.get(id)
  if (timer) {
    clearTimeout(timer)
    timers.delete(id)
  }
  const index = toasts.findIndex((toast) => toast.id === id)
  if (index !== -1) toasts.splice(index, 1)
}

const push = (type, message, timeout = DEFAULT_TOAST_TIMEOUT_MS) => {
  const id = nextId++
  toasts.push({ id, type, message })
  if (timeout) {
    timers.set(
      id,
      setTimeout(() => dismiss(id), timeout)
    )
  }
  return id
}

export const useToast = () => ({
  toasts,
  dismiss,
  success: (message) => push('success', message),
  error: (message) => push('error', message),
})
