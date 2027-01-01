import { watch, nextTick, onBeforeUnmount } from 'vue'

const FOCUSABLE = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled]):not([type="hidden"])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(',')

const FIELD_SELECTOR =
  'input:not([type="hidden"]):not([disabled]), select:not([disabled]), textarea:not([disabled])'

const getFocusable = (root) => [...root.querySelectorAll(FOCUSABLE)].filter((el) => el.offsetParent !== null)

export const focusFirstIn = (root) => {
  if (!root) return
  const target =
    root.querySelector('[data-autofocus]') ||
    root.querySelector(FIELD_SELECTOR) ||
    getFocusable(root)[0]
  target?.focus?.()
}

export const useFocusTrap = (containerRef, isActive, onEscape) => {
  let previous = null

  const onKeydown = (event) => {
    if (event.key === 'Escape') {
      onEscape?.()
      return
    }
    if (event.key !== 'Tab') return
    const root = containerRef.value
    if (!root) return

    const items = getFocusable(root)
    if (!items.length) {
      event.preventDefault()
      return
    }

    const first = items[0]
    const last = items[items.length - 1]
    const active = document.activeElement

    if (event.shiftKey) {
      if (active === first || !root.contains(active)) {
        event.preventDefault()
        last.focus()
      }
    } else if (active === last || !root.contains(active)) {
      event.preventDefault()
      first.focus()
    }
  }

  const restoreFocus = () => {
    if (previous && typeof previous.focus === 'function' && document.contains(previous)) {
      previous.focus()
    }
    previous = null
  }

  watch(
    isActive,
    async (active) => {
      if (active) {
        previous = document.activeElement
        document.addEventListener('keydown', onKeydown, true)
        await nextTick()
        focusFirstIn(containerRef.value)
      } else {
        document.removeEventListener('keydown', onKeydown, true)
        restoreFocus()
      }
    },
    { immediate: true, flush: 'post' }
  )

  onBeforeUnmount(() => {
    document.removeEventListener('keydown', onKeydown, true)
    restoreFocus()
  })
}
