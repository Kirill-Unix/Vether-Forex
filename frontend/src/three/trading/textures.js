import * as THREE from 'three'
import { createCanvasTexture, mulberry32 } from '../helpers'

const GRID_CELL = 128
const BANNER_CELL = 32
const BANNER_WIDTH = 1024
const BANNER_HEIGHT = 128
const NAME_SPRITE_WIDTH = 512
const NAME_SPRITE_HEIGHT = 128
const CLOUD_SIZE = 256
const MONO_FONT = '"JetBrains Mono", monospace'

export const makeGridTexture = () => {
  const { texture } = createCanvasTexture(2048, 1280, (ctx, width, height) => {
    ctx.fillStyle = 'rgba(7, 12, 18, 0.88)'
    ctx.fillRect(0, 0, width, height)
    ctx.strokeStyle = 'rgba(14, 203, 129, 0.07)'
    ctx.lineWidth = 2
    for (let x = 0; x <= width; x += GRID_CELL) {
      ctx.beginPath()
      ctx.moveTo(x, 0)
      ctx.lineTo(x, height)
      ctx.stroke()
    }
    for (let y = 0; y <= height; y += GRID_CELL) {
      ctx.beginPath()
      ctx.moveTo(0, y)
      ctx.lineTo(width, y)
      ctx.stroke()
    }
    const gradient = ctx.createLinearGradient(0, 0, 0, height)
    gradient.addColorStop(0, 'rgba(14, 203, 129, 0.05)')
    gradient.addColorStop(0.5, 'rgba(0, 0, 0, 0)')
    gradient.addColorStop(1, 'rgba(246, 70, 93, 0.05)')
    ctx.fillStyle = gradient
    ctx.fillRect(0, 0, width, height)
  }, 8)
  return texture
}

export const paintLabel = (canvas, title, subtitle) => {
  const ctx = canvas.getContext('2d')
  ctx.clearRect(0, 0, canvas.width, canvas.height)
  ctx.font = `700 148px ${MONO_FONT}`
  ctx.fillStyle = '#d9f7ec'
  ctx.shadowColor = 'rgba(14, 203, 129, 0.9)'
  ctx.shadowBlur = 40
  ctx.fillText(title, 40, 172)
  ctx.font = `600 88px ${MONO_FONT}`
  const isNegative = subtitle.includes('-')
  ctx.fillStyle = isNegative ? '#f6465d' : '#0ecb81'
  ctx.shadowColor = isNegative ? 'rgba(246,70,93,0.8)' : 'rgba(14,203,129,0.8)'
  ctx.fillText(subtitle, 40, 316)
}

export const makeCheckerTexture = () => {
  const { texture } = createCanvasTexture(256, 64, (ctx, width, height) => {
    for (let y = 0; y < height / BANNER_CELL; y++) {
      for (let x = 0; x < width / BANNER_CELL; x++) {
        ctx.fillStyle = (x + y) % 2 === 0 ? '#e8eef5' : '#0a1018'
        ctx.fillRect(x * BANNER_CELL, y * BANNER_CELL, BANNER_CELL, BANNER_CELL)
      }
    }
  })
  return texture
}

export const makeBannerTexture = (text) => {
  const { texture } = createCanvasTexture(
    BANNER_WIDTH,
    BANNER_HEIGHT,
    (ctx, width, height) => {
      ctx.fillStyle = '#060d14'
      ctx.fillRect(0, 0, width, height)
      for (let y = 0; y < height / BANNER_CELL; y++) {
        for (let x = 0; x < 2; x++) {
          ctx.fillStyle = (x + y) % 2 === 0 ? '#e8eef5' : '#0a1018'
          ctx.fillRect(x * BANNER_CELL, y * BANNER_CELL, BANNER_CELL, BANNER_CELL)
          ctx.fillRect(width - (x + 1) * BANNER_CELL, y * BANNER_CELL, BANNER_CELL, BANNER_CELL)
        }
      }
      ctx.font = `800 74px ${MONO_FONT}`
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillStyle = '#35e0a1'
      ctx.shadowColor = 'rgba(14,203,129,0.95)'
      ctx.shadowBlur = 26
      ctx.fillText(text, width / 2, height / 2 + 4)
    },
    8
  )
  return texture
}

export const makeNameSprite = (name, hexColor) => {
  const { texture } = createCanvasTexture(
    NAME_SPRITE_WIDTH,
    NAME_SPRITE_HEIGHT,
    (ctx, width, height) => {
      ctx.font = `800 72px ${MONO_FONT}`
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillStyle = `#${hexColor.toString(16).padStart(6, '0')}`
      ctx.shadowColor = ctx.fillStyle
      ctx.shadowBlur = 18
      ctx.fillText(name, width / 2, height / 2 + 4)
    }
  )
  const material = new THREE.SpriteMaterial({
    map: texture,
    transparent: true,
    depthWrite: false,
  })
  const sprite = new THREE.Sprite(material)
  sprite.scale.set(2.8, 0.7, 1)
  sprite.position.set(0, 2.7, 0)
  return sprite
}

export const makeCloudTexture = () => {
  const { texture } = createCanvasTexture(CLOUD_SIZE, CLOUD_SIZE, (ctx) => {
    const gradient = ctx.createRadialGradient(128, 128, 10, 128, 128, 128)
    gradient.addColorStop(0, 'rgba(230,255,245,0.95)')
    gradient.addColorStop(0.45, 'rgba(190,235,220,0.55)')
    gradient.addColorStop(1, 'rgba(190,235,220,0)')
    ctx.fillStyle = gradient
    ctx.fillRect(0, 0, CLOUD_SIZE, CLOUD_SIZE)
  })
  return texture
}

const centerCandles = (candles) => {
  const min = Math.min(...candles.map((candle) => candle.low))
  const max = Math.max(...candles.map((candle) => candle.high))
  const mid = (min + max) / 2
  candles.forEach((candle) => {
    candle.open -= mid
    candle.close -= mid
    candle.low -= mid
    candle.high -= mid
  })
  return candles
}

export const createCandleData = (count, bias, seed) => {
  const random = mulberry32(seed)
  const candles = []
  let previousClose = 0
  for (let index = 0; index < count; index++) {
    const drift = bias * 0.55
    const noiseAmplitude = Math.abs(bias) < 0.5 ? 2.4 : 1.5
    const delta = (random() - 0.5) * noiseAmplitude + drift
    const open = previousClose
    const close = open + delta
    const bodyLow = Math.min(open, close)
    const bodyHigh = Math.max(open, close)
    const upperWick = 0.25 + random() * 1.1
    const lowerWick = 0.25 + random() * 1.1
    candles.push({
      open,
      close,
      body: Math.max(Math.abs(close - open), 0.22),
      low: bodyLow - lowerWick,
      high: bodyHigh + upperWick,
      bullish: close >= open,
    })
    previousClose = close
  }
  return centerCandles(candles)
}
