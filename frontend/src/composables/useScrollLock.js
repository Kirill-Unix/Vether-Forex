import { watch, onBeforeUnmount } from 'vue'

let lockCount = 0
let lockedEl = null
let previousOverflow = ''

const lock = () => {
  lockCount++
  if (lockCount > 1) return
  lockedEl = document.querySelector('main')
  if (lockedEl) {
    previousOverflow = lockedEl.style.overflow
    lockedEl.style.overflow = 'hidden'
  }
}

const unlock = () => {
  if (lockCount === 0) return
  lockCount--
  if (lockCount > 0) return
  if (lockedEl) {
    lockedEl.style.overflow = previousOverflow
    lockedEl = null
  }
}

// Locks scrolling of the app's <main> container while `isActive()` is true
// (modals, bottom sheets and the mobile drawer).
export const useScrollLock = (isActive) => {
  let held = false

  const release = () => {
    if (!held) return
    held = false
    unlock()
  }

  watch(
    isActive,
    (active) => {
      if (active && !held) {
        held = true
        lock()
      } else if (!active) {
        release()
      }
    },
    { immediate: true }
  )

  onBeforeUnmount(release)
}
