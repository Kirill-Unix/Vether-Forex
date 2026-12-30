import { watch, nextTick, onBeforeUnmount } from 'vue'

const FOCUSABLE = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled]):not([type="hidden"])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(',')

const getFocusable = (root) =>
  [...root.querySelectorAll(FOCUSABLE)].filter((el) => el.offsetParent !== null)

// Keeps keyboard focus inside `containerRef` while `isActive()` is true,
// focuses the first control (or [data-autofocus]) and restores focus on close.
export const useFocusTrap = (containerRef, isActive) => {
  let previous = null

  const onKeydown = (event) => {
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
        const root = containerRef.value
        if (!root) return
        const target = root.querySelector('[data-autofocus]') || getFocusable(root)[0]
        target?.focus?.()
      } else {
        document.removeEventListener('keydown', onKeydown, true)
        restoreFocus()
      }
    },
    { immediate: true, flush: 'post' }
  )

  onBeforeUnmount(() => {
    document.removeEventListener('keydown', onKeydown, true)
    // Restore focus when the host element is removed while the trap is still active (e.g. v-if modals)
    restoreFocus()
  })
}
