import * as THREE from 'three'

export const mulberry32 = (seed) => {
  let state = seed
  return () => {
    let value = (state += 0x6d2b79f5)
    value = Math.imul(value ^ (value >>> 15), value | 1)
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61)
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296
  }
}

export const clamp01 = (value) => Math.max(0, Math.min(1, value))

export const easeOutCubic = (value) => 1 - Math.pow(1 - value, 3)

export const easeOutBack = (value) => {
  const overshoot = 1.70158
  const factor = overshoot + 1
  return 1 + factor * Math.pow(value - 1, 3) + overshoot * Math.pow(value - 1, 2)
}

export const smoothstep = (value) => value * value * (3 - 2 * value)

export const roundedRectPath = (ctx, x, y, width, height, radius) => {
  const right = x + width
  const bottom = y + height
  ctx.beginPath()
  ctx.moveTo(x + radius, y)
  ctx.arcTo(right, y, right, bottom, radius)
  ctx.arcTo(right, bottom, x, bottom, radius)
  ctx.arcTo(x, bottom, x, y, radius)
  ctx.arcTo(x, y, right, y, radius)
  ctx.closePath()
}

export const createCanvasTexture = (width, height, draw, anisotropy = 0) => {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  draw(ctx, width, height)
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  if (anisotropy) texture.anisotropy = anisotropy
  return { canvas, ctx, texture }
}

export const disposeObject = (object) => {
  object.traverse((child) => {
    if (child.geometry) child.geometry.dispose()
    if (!child.material) return
    const materials = Array.isArray(child.material) ? child.material : [child.material]
    materials.forEach((material) => {
      if (material.map) material.map.dispose()
      material.dispose()
    })
  })
}
