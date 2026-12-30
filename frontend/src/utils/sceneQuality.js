export const LOW_POWER_MAX_WIDTH = 768
export const LOW_POWER_MAX_DPR = 1.25
export const HIGH_POWER_MAX_DPR = 2
export const LOW_POWER_FRAME_MS = 32

export const isLowPowerDevice = () =>
  window.matchMedia('(pointer: coarse)').matches || window.innerWidth < LOW_POWER_MAX_WIDTH

export const prefersReducedMotion = () =>
  window.matchMedia('(prefers-reduced-motion: reduce)').matches

export const getSceneDpr = (lowPower) =>
  Math.min(window.devicePixelRatio, lowPower ? LOW_POWER_MAX_DPR : HIGH_POWER_MAX_DPR)
