<template>
  <div ref="container" class="fixed inset-0 z-0 pointer-events-none"></div>

  <div
    class="pointer-events-none fixed bottom-5 left-5 z-20 hidden items-center gap-3 rounded-xl border border-vether-border/70 bg-vether-bg/70 px-4 py-2 font-mono text-[11px] backdrop-blur-md sm:flex"
    :class="collapsed ? 'lg:left-[100px]' : 'lg:left-[280px]'"
  >
    <span class="flex items-center gap-1.5">
      <span class="h-1.5 w-1.5 animate-pulse rounded-full bg-vether-success"></span>
      <span class="font-semibold tracking-wide text-vether-text">EUR/USD</span>
    </span>
    <span class="text-vether-text-secondary">H1</span>
    <span :class="hud.up ? 'text-vether-success' : 'text-vether-danger'">{{ hud.price }}</span>
    <span :class="hud.up ? 'text-vether-success' : 'text-vether-danger'">
      {{ hud.up ? '▲ +' : '▼ -' }}{{ hud.change }}%
    </span>
    <span class="hidden text-vether-text-secondary/70 xl:inline">
      O {{ hud.open }} H {{ hud.high }} L {{ hud.low }}
    </span>
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted } from 'vue'
import * as THREE from 'three'
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js'
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js'
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js'
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js'

const container = ref(null)

defineProps({
  collapsed: {
    type: Boolean,
    default: false,
  },
})

const hud = ref({
  price: '1.0894',
  change: '0.24',
  up: true,
  open: '1.0850',
  high: '1.0920',
  low: '1.0782',
})

const GREEN = 0x0ecb81
const GREEN_LIGHT = 0x35e0a1
const RED = 0xf6465d
const ACCENT = 0xa29bfe
const BG = 0x05070d
const FLOOR_Y = -9
const CENTER_Y = 4
const BASE_PRICE = 1.085
const DISPLAY_RANGE = 0.014

let scene, camera, renderer, composer, bloomPass, chart
let chartMeta = null
let labelsGroup = null
let headerSprite = null
let disposed = false
let rafId = 0
let onResizeHandler = null
let onPointerMove = null
let onPointerLeave = null
let onContextLost = null
let lowPower = false
let reducedMotion = false

const pointer = { x: 0, y: 0 }
const smoothed = { x: 0, y: 0 }

const mulberry32 = (a) => {
  return function () {
    let t = (a += 0x6d2b79f5)
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const roundRect = (ctx, x, y, w, h, r) => {
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.lineTo(x + w - r, y)
  ctx.quadraticCurveTo(x + w, y, x + w, y + r)
  ctx.lineTo(x + w, y + h - r)
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h)
  ctx.lineTo(x + r, y + h)
  ctx.quadraticCurveTo(x, y + h, x, y + h - r)
  ctx.lineTo(x, y + r)
  ctx.quadraticCurveTo(x, y, x + r, y)
  ctx.closePath()
}

const makeSprite = (w, h, worldHeight, draw, options = {}) => {
  const { opacity = 1, anchor = 'center', depthTest = true, renderOrder = 0 } = options
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')
  draw(ctx, w, h)

  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.anisotropy = 4

  const material = new THREE.SpriteMaterial({
    map: texture,
    transparent: true,
    depthWrite: false,
    depthTest,
    toneMapped: false,
    opacity,
  })

  const sprite = new THREE.Sprite(material)
  sprite.scale.set((w / h) * worldHeight, worldHeight, 1)
  if (anchor === 'left') sprite.center.set(0, 0.5)
  if (anchor === 'right') sprite.center.set(1, 0.5)
  sprite.renderOrder = renderOrder
  return sprite
}

const disposeObject = (obj) => {
  obj.traverse((child) => {
    if (child.geometry) child.geometry.dispose()
    if (child.material) {
      const mats = Array.isArray(child.material) ? child.material : [child.material]
      mats.forEach((m) => {
        if (m.map) m.map.dispose()
        m.dispose()
      })
    }
  })
}

const buildChart = () => {
  const group = new THREE.Group()
  const rand = mulberry32(20260425)
  const count = 84
  const spacing = 1.05
  const totalWidth = (count - 1) * spacing

  const candles = []
  let prev = 0
  let min = Infinity
  let max = -Infinity

  for (let i = 0; i < count; i++) {
    const trend = 0.32 * Math.sin(i / 8.5) + 0.14 + 0.1 * Math.sin(i / 3.1)
    let delta = (rand() - 0.5) * 1.0 + trend
    if (Math.abs(delta) < 0.14) delta = delta >= 0 ? 0.14 : -0.14
    const open = prev
    const close = open + delta
    const high = Math.max(open, close) + 0.18 + rand() * 0.75
    const low = Math.min(open, close) - 0.18 - rand() * 0.75
    candles.push({ open, close, high, low })
    prev = close
    min = Math.min(min, low)
    max = Math.max(max, high)
  }

  const scaleY = 21 / (max - min)
  const mid = (max + min) / 2
  const mapY = (v) => (v - mid) * scaleY + CENTER_Y
  const priceScale = DISPLAY_RANGE / (max - min)
  const priceAt = (v) => BASE_PRICE + (v - mid) * priceScale
  const priceAtY = (y) => priceAt((y - CENTER_Y) / scaleY + mid)

  const yTop = mapY(max)
  const yBottom = mapY(min)
  const half = totalWidth / 2

  const greenMat = new THREE.MeshStandardMaterial({
    color: GREEN,
    emissive: GREEN,
    emissiveIntensity: 1.25,
    roughness: 0.35,
    metalness: 0.25,
  })
  const redMat = new THREE.MeshStandardMaterial({
    color: RED,
    emissive: RED,
    emissiveIntensity: 1.25,
    roughness: 0.35,
    metalness: 0.25,
  })
  const greenDim = new THREE.MeshBasicMaterial({ color: GREEN, transparent: true, opacity: 0.09, depthWrite: false })
  const redDim = new THREE.MeshBasicMaterial({ color: RED, transparent: true, opacity: 0.09, depthWrite: false })

  const reflection = new THREE.Group()
  const wickGeo = new THREE.BoxGeometry(0.07, 1, 0.07)
  const bodyGeo = new THREE.BoxGeometry(0.72, 1, 0.16)

  candles.forEach((c, i) => {
    const x = (i - (count - 1) / 2) * spacing
    const isUp = c.close >= c.open
    const mat = isUp ? greenMat : redMat
    const dimMat = isUp ? greenDim : redDim

    const yHigh = mapY(c.high)
    const yLow = mapY(c.low)
    const yOpen = mapY(c.open)
    const yClose = mapY(c.close)

    const wick = new THREE.Mesh(wickGeo, mat)
    wick.position.set(x, (yHigh + yLow) / 2, 0)
    wick.scale.y = Math.max(yHigh - yLow, 0.05)
    group.add(wick)

    const body = new THREE.Mesh(bodyGeo, mat)
    body.position.set(x, (yOpen + yClose) / 2, 0)
    body.scale.y = Math.max(Math.abs(yClose - yOpen), 0.12)
    group.add(body)

    const rWick = new THREE.Mesh(wickGeo, dimMat)
    rWick.position.set(x, (yHigh + yLow) / 2, 0)
    rWick.scale.y = Math.max(yHigh - yLow, 0.05)
    reflection.add(rWick)

    const rBody = new THREE.Mesh(bodyGeo, dimMat)
    rBody.position.set(x, (yOpen + yClose) / 2, 0)
    rBody.scale.y = Math.max(Math.abs(yClose - yOpen), 0.12)
    reflection.add(rBody)
  })

  reflection.scale.y = -1
  reflection.position.y = FLOOR_Y * 2
  group.add(reflection)

  const period = 8
  const maPoints = []
  let maLast = 0
  for (let i = 0; i < count; i++) {
    const from = Math.max(0, i - period + 1)
    let sum = 0
    for (let j = from; j <= i; j++) sum += candles[j].close
    const avg = sum / (i - from + 1)
    maLast = avg
    const x = (i - (count - 1) / 2) * spacing
    maPoints.push(new THREE.Vector3(x, mapY(avg), 0.22))
  }
  const maCurve = new THREE.CatmullRomCurve3(maPoints, false, 'catmullrom', 0.5)
  const maMat = new THREE.MeshStandardMaterial({
    color: ACCENT,
    emissive: ACCENT,
    emissiveIntensity: 1.9,
    roughness: 0.25,
    metalness: 0.1,
  })
  group.add(new THREE.Mesh(new THREE.TubeGeometry(maCurve, 400, 0.075, 6, false), maMat))
  group.add(
    new THREE.Mesh(
      new THREE.TubeGeometry(maCurve, 220, 0.26, 6, false),
      new THREE.MeshBasicMaterial({
        color: ACCENT,
        transparent: true,
        opacity: 0.14,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      })
    )
  )

  const rMa = new THREE.Mesh(
    new THREE.TubeGeometry(maCurve, 180, 0.075, 5, false),
    new THREE.MeshBasicMaterial({ color: ACCENT, transparent: true, opacity: 0.12, depthWrite: false })
  )
  rMa.scale.y = -1
  rMa.position.y = FLOOR_Y * 2
  group.add(rMa)

  const volGeo = new THREE.BoxGeometry(0.66, 1, 0.5)
  const volGreen = new THREE.MeshStandardMaterial({
    color: GREEN,
    emissive: GREEN,
    emissiveIntensity: 0.45,
    transparent: true,
    opacity: 0.55,
    roughness: 0.5,
  })
  const volRed = new THREE.MeshStandardMaterial({
    color: RED,
    emissive: RED,
    emissiveIntensity: 0.45,
    transparent: true,
    opacity: 0.55,
    roughness: 0.5,
  })

  for (let i = 0; i < count; i++) {
    const x = (i - (count - 1) / 2) * spacing
    const h = 0.35 + Math.abs(candles[i].close - candles[i].open) * 1.4 + rand() * 0.9
    const vol = new THREE.Mesh(volGeo, candles[i].close >= candles[i].open ? volGreen : volRed)
    vol.position.set(x, FLOOR_Y + h / 2, 2.4)
    vol.scale.y = h
    group.add(vol)
  }

  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(260, 160),
    new THREE.MeshStandardMaterial({ color: 0x070b12, roughness: 0.65, metalness: 0.55 })
  )
  floor.rotation.x = -Math.PI / 2
  floor.position.y = FLOOR_Y
  group.add(floor)

  const grid = new THREE.GridHelper(260, 80, GREEN, 0x123028)
  grid.position.y = FLOOR_Y + 0.01
  grid.material.transparent = true
  grid.material.opacity = 0.2
  group.add(grid)

  const backdropGrid = new THREE.GridHelper(320, 64, 0x1c2a4a, 0x101827)
  backdropGrid.rotation.x = Math.PI / 2
  backdropGrid.position.set(0, 6, -26)
  backdropGrid.material.transparent = true
  backdropGrid.material.opacity = 0.16
  group.add(backdropGrid)

  const last = candles[count - 1]
  const first = candles[0]

  let buyIdx = 0
  let sellIdx = 0
  for (let i = 1; i < count; i++) {
    if (candles[i].close < candles[buyIdx].close) buyIdx = i
    if (candles[i].close > candles[sellIdx].close) sellIdx = i
  }

  const lastUp = last.close >= last.open
  const lastPrice = priceAt(last.close)
  const firstPrice = priceAt(first.open)
  const changePct = ((lastPrice - firstPrice) / firstPrice) * 100

  hud.value = {
    price: lastPrice.toFixed(4),
    change: Math.abs(changePct).toFixed(2),
    up: changePct >= 0,
    open: priceAt(last.open).toFixed(4),
    high: priceAt(last.high).toFixed(4),
    low: priceAt(last.low).toFixed(4),
  }

  const meta = {
    group,
    mapY,
    priceAt,
    priceAtY,
    count,
    spacing,
    totalWidth,
    half,
    yTop,
    yBottom,
    lastY: mapY(last.close),
    lastUp,
    lastPrice,
    maLastY: mapY(maLast),
    buyIdx,
    sellIdx,
    candles,
  }

  return meta
}

const drawPairHeader = (meta) => (ctx, w, h) => {
  const up = meta.lastUp
  const color = up ? '#0ecb81' : '#f6465d'
  const price = meta.lastPrice.toFixed(4)
  const firstPrice = meta.priceAt(meta.candles[0].open)
  const changePct = Math.abs(((meta.lastPrice - firstPrice) / firstPrice) * 100).toFixed(2)

  ctx.clearRect(0, 0, w, h)

  ctx.font = '800 112px Inter, sans-serif'
  ctx.fillStyle = '#f2f5ff'
  ctx.textBaseline = 'alphabetic'
  ctx.fillText('EUR/USD', 12, 122)
  const titleW = ctx.measureText('EUR/USD').width

  ctx.fillStyle = 'rgba(162,155,254,0.18)'
  ctx.strokeStyle = 'rgba(162,155,254,0.65)'
  ctx.lineWidth = 3
  roundRect(ctx, 12 + titleW + 28, 46, 108, 70, 18)
  ctx.fill()
  ctx.stroke()
  ctx.font = '700 44px "JetBrains Mono", monospace'
  ctx.fillStyle = '#b8b0ff'
  ctx.textAlign = 'center'
  ctx.fillText('H1', 12 + titleW + 28 + 54, 96)
  ctx.textAlign = 'left'

  ctx.font = '500 34px "JetBrains Mono", monospace'
  ctx.fillStyle = '#8a94b0'
  ctx.fillText('EURO / US DOLLAR · SPOT · VETHER TERMINAL', 14, 188)

  ctx.save()
  ctx.shadowColor = color
  ctx.shadowBlur = 22
  ctx.font = '700 96px "JetBrains Mono", monospace'
  ctx.fillStyle = color
  ctx.fillText(price, 14, 314)
  const priceW = ctx.measureText(price).width
  ctx.restore()

  ctx.font = '700 50px "JetBrains Mono", monospace'
  ctx.fillStyle = color
  ctx.fillText(`${up ? '▲' : '▼'} ${up ? '+' : '-'}${changePct}%`, 14 + priceW + 44, 308)

  ctx.font = '500 32px "JetBrains Mono", monospace'
  ctx.fillStyle = '#7c88a6'
  const last = meta.candles[meta.candles.length - 1]
  ctx.fillText(
    `O ${meta.priceAt(last.open).toFixed(4)}   H ${meta.priceAt(last.high).toFixed(4)}   L ${meta.priceAt(last.low).toFixed(4)}   C ${price}`,
    14,
    374
  )
}

const buildLabels = () => {
  if (!scene || !chart || !chartMeta) return

  if (labelsGroup) {
    chart.remove(labelsGroup)
    disposeObject(labelsGroup)
    labelsGroup = null
  }
  if (headerSprite) {
    scene.remove(headerSprite)
    disposeObject(headerSprite)
    headerSprite = null
  }

  const meta = chartMeta
  const half = meta.half
  labelsGroup = new THREE.Group()

  const axisX = half + 2.2
  const ticks = 6
  const lineMat = new THREE.MeshBasicMaterial({
    color: 0x2b3b5c,
    transparent: true,
    opacity: 0.55,
  })
  const vertMat = new THREE.MeshBasicMaterial({
    color: 0x22314f,
    transparent: true,
    opacity: 0.4,
  })

  for (let k = 0; k < ticks; k++) {
    const y = meta.yTop - (k * (meta.yTop - meta.yBottom)) / (ticks - 1)
    const line = new THREE.Mesh(new THREE.BoxGeometry(meta.totalWidth + 1.2, 0.035, 0.035), lineMat)
    line.position.set(0, y, -0.6)
    labelsGroup.add(line)

    const priceText = meta.priceAtY(y).toFixed(4)
    const axisSprite = makeSprite(
      256,
      64,
      0.82,
      (ctx, w, h) => {
        ctx.clearRect(0, 0, w, h)
        ctx.font = '500 40px "JetBrains Mono", monospace'
        ctx.fillStyle = '#7d8aa8'
        ctx.textBaseline = 'middle'
        ctx.fillText(priceText, 18, h / 2 + 2)
      },
      { anchor: 'left', opacity: 0.9, renderOrder: 6 }
    )
    axisSprite.position.set(axisX, y, 0.3)
    labelsGroup.add(axisSprite)
  }

  for (let i = 6; i < meta.count; i += 6) {
    const x = (i - (meta.count - 1) / 2) * meta.spacing
    const vLine = new THREE.Mesh(new THREE.BoxGeometry(0.035, meta.yTop - meta.yBottom + 1, 0.035), vertMat)
    vLine.position.set(x, (meta.yTop + meta.yBottom) / 2, -0.65)
    labelsGroup.add(vLine)
  }

  const timeLabels = ['09:00', '10:00', '11:00', '12:00', '13:00', '14:00', '15:00']
  timeLabels.forEach((label, idx) => {
    const t = idx / (timeLabels.length - 1)
    const x = -half + t * meta.totalWidth
    const sprite = makeSprite(
      200,
      64,
      0.72,
      (ctx, w, h) => {
        ctx.clearRect(0, 0, w, h)
        ctx.font = '500 38px "JetBrains Mono", monospace'
        ctx.fillStyle = '#6f7d9c'
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        ctx.fillText(label, w / 2, h / 2 + 2)
      },
      { opacity: 0.85, renderOrder: 6 }
    )
    sprite.position.set(x, FLOOR_Y + 0.75, 5)
    labelsGroup.add(sprite)
  })

  const frameMat = new THREE.MeshStandardMaterial({
    color: ACCENT,
    emissive: ACCENT,
    emissiveIntensity: 1.2,
    transparent: true,
    opacity: 0.42,
  })
  const frameTop = meta.yTop + 2.2
  const frameBottom = FLOOR_Y + 0.2
  const frameLeft = -(half + 0.9)
  const frameRight = half + 0.9

  const topBar = new THREE.Mesh(new THREE.BoxGeometry(frameRight - frameLeft + 0.08, 0.09, 0.09), frameMat)
  topBar.position.set((frameLeft + frameRight) / 2, frameTop, -0.9)
  labelsGroup.add(topBar)
  const bottomBar = new THREE.Mesh(new THREE.BoxGeometry(frameRight - frameLeft + 0.08, 0.09, 0.09), frameMat)
  bottomBar.position.set((frameLeft + frameRight) / 2, frameBottom, -0.9)
  labelsGroup.add(bottomBar)
  const leftBar = new THREE.Mesh(new THREE.BoxGeometry(0.09, frameTop - frameBottom, 0.09), frameMat)
  leftBar.position.set(frameLeft, (frameTop + frameBottom) / 2, -0.9)
  labelsGroup.add(leftBar)
  const rightBar = new THREE.Mesh(new THREE.BoxGeometry(0.09, frameTop - frameBottom, 0.09), frameMat)
  rightBar.position.set(frameRight, (frameTop + frameBottom) / 2, -0.9)
  labelsGroup.add(rightBar)

  const lastColor = meta.lastUp ? '#0ecb81' : '#f6465d'
  const lastPoints = [
    new THREE.Vector3(-half - 1.5, meta.lastY, 0.35),
    new THREE.Vector3(half + 2.0, meta.lastY, 0.35),
  ]
  const lastLineGeo = new THREE.BufferGeometry().setFromPoints(lastPoints)
  const lastLineMat = new THREE.LineDashedMaterial({
    color: meta.lastUp ? GREEN : RED,
    dashSize: 0.42,
    gapSize: 0.3,
    transparent: true,
    opacity: 0.75,
  })
  const lastLine = new THREE.Line(lastLineGeo, lastLineMat)
  lastLine.computeLineDistances()
  labelsGroup.add(lastLine)

  const priceTag = makeSprite(
    300,
    96,
    1.35,
    (ctx, w, h) => {
      ctx.clearRect(0, 0, w, h)
      ctx.save()
      ctx.shadowColor = lastColor
      ctx.shadowBlur = 20
      ctx.fillStyle = lastColor
      roundRect(ctx, 6, 8, w - 12, h - 16, 20)
      ctx.fill()
      ctx.restore()
      ctx.font = '700 46px "JetBrains Mono", monospace'
      ctx.fillStyle = '#04170f'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText(meta.lastPrice.toFixed(4), w / 2, h / 2 + 2)
    },
    { anchor: 'left', depthTest: false, renderOrder: 20 }
  )
  priceTag.position.set(axisX - 0.2, meta.lastY, 0.8)
  labelsGroup.add(priceTag)

  const maLabel = makeSprite(
    240,
    64,
    0.78,
    (ctx, w, h) => {
      ctx.clearRect(0, 0, w, h)
      ctx.font = '600 40px "JetBrains Mono", monospace'
      ctx.fillStyle = '#b8b0ff'
      ctx.textBaseline = 'middle'
      ctx.fillText('MA 8', 10, h / 2 + 2)
    },
    { anchor: 'left', opacity: 0.95, renderOrder: 8 }
  )
  maLabel.position.set(axisX, meta.maLastY, 0.5)
  labelsGroup.add(maLabel)

  const volLabel = makeSprite(
    240,
    64,
    0.78,
    (ctx, w, h) => {
      ctx.clearRect(0, 0, w, h)
      ctx.font = '600 38px "JetBrains Mono", monospace'
      ctx.fillStyle = '#7d8aa8'
      ctx.textBaseline = 'middle'
      ctx.fillText('VOL', 8, h / 2 + 2)
    },
    { anchor: 'left', opacity: 0.85, renderOrder: 8 }
  )
  volLabel.position.set(-half, FLOOR_Y + 3.4, 2.4)
  labelsGroup.add(volLabel)

  const makeTradePill = (text, color, glowRGB, arrow) =>
    makeSprite(
      380,
      100,
      1.45,
      (ctx, w, h) => {
        ctx.clearRect(0, 0, w, h)
        ctx.fillStyle = `rgba(${glowRGB}, 0.16)`
        ctx.strokeStyle = color
        ctx.lineWidth = 4
        roundRect(ctx, 8, 10, w - 16, h - 20, 26)
        ctx.fill()
        ctx.stroke()
        ctx.font = '700 44px "JetBrains Mono", monospace'
        ctx.fillStyle = color
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        ctx.fillText(`${arrow} ${text}`, w / 2, h / 2 + 2)
      },
      { opacity: 0.95, renderOrder: 12 }
    )

  const buyCandle = meta.candles[meta.buyIdx]
  const buyX = (meta.buyIdx - (meta.count - 1) / 2) * meta.spacing
  const buyPill = makeTradePill('BUY 0.10', '#35e0a1', '14,203,129', '▲')
  buyPill.position.set(buyX, meta.mapY(buyCandle.low) - 1.6, 0.55)
  labelsGroup.add(buyPill)

  const sellCandle = meta.candles[meta.sellIdx]
  const sellX = (meta.sellIdx - (meta.count - 1) / 2) * meta.spacing
  const sellPill = makeTradePill('SELL 0.10', '#ff6b7d', '246,70,93', '▼')
  sellPill.position.set(sellX, meta.mapY(sellCandle.high) + 1.6, 0.55)
  labelsGroup.add(sellPill)

  chart.add(labelsGroup)

  headerSprite = makeSprite(1280, 400, 9.2, drawPairHeader(meta), {
    anchor: 'left',
    opacity: 1,
    renderOrder: 15,
  })
  headerSprite.position.set(-27, 21, 8)
  scene.add(headerSprite)
}

const getCameraDistance = () => {
  const aspect = window.innerWidth / window.innerHeight
  const fovRad = (46 * Math.PI) / 180
  const needed = 92 / (2 * Math.tan(fovRad / 2) * aspect)
  return Math.max(54, needed)
}

const init = () => {
  if (!container.value) return

  scene = new THREE.Scene()
  scene.fog = new THREE.FogExp2(BG, 0.0075)

  const w = window.innerWidth
  const h = window.innerHeight

  camera = new THREE.PerspectiveCamera(46, w / h, 0.1, 600)
  camera.position.set(0, 8.5, getCameraDistance())
  camera.lookAt(0, 3.5, 0)

  lowPower = window.matchMedia('(pointer: coarse)').matches || window.innerWidth < 768
  reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const dpr = Math.min(window.devicePixelRatio, lowPower ? 1.25 : 2)

  renderer = new THREE.WebGLRenderer({
    antialias: !lowPower,
    powerPreference: lowPower ? 'default' : 'high-performance',
  })
  renderer.setPixelRatio(dpr)
  renderer.setSize(w, h)
  renderer.setClearColor(BG, 1)
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.05
  renderer.outputColorSpace = THREE.SRGBColorSpace
  container.value.appendChild(renderer.domElement)

  onContextLost = (event) => {
    event.preventDefault()
    disposed = true
    cancelAnimationFrame(rafId)
  }
  renderer.domElement.addEventListener('webglcontextlost', onContextLost, false)

  // Bloom post-processing is skipped on phones/tablets to keep scrolling smooth
  if (!lowPower) {
    composer = new EffectComposer(renderer)
    composer.setPixelRatio(dpr)
    composer.setSize(w, h)
    composer.addPass(new RenderPass(scene, camera))
    bloomPass = new UnrealBloomPass(new THREE.Vector2(w, h), 0.62, 0.55, 0.28)
    composer.addPass(bloomPass)
    composer.addPass(new OutputPass())
  }

  scene.add(new THREE.AmbientLight(0x3a4a6a, 0.85))
  const dirLight = new THREE.DirectionalLight(0xffffff, 0.8)
  dirLight.position.set(-20, 40, 30)
  scene.add(dirLight)

  const greenLight = new THREE.PointLight(GREEN, 110, 180, 1.5)
  greenLight.position.set(-26, 14, 20)
  scene.add(greenLight)
  const redLight = new THREE.PointLight(RED, 85, 180, 1.5)
  redLight.position.set(26, 8, 18)
  scene.add(redLight)
  const accentLight = new THREE.PointLight(ACCENT, 70, 160, 1.5)
  accentLight.position.set(0, 18, 26)
  scene.add(accentLight)

  chartMeta = buildChart()
  chart = chartMeta.group
  scene.add(chart)
  buildLabels()

  if (document.fonts?.ready) {
    document.fonts.ready.then(() => {
      if (!disposed) buildLabels()
    })
  }

  const dustGeo = new THREE.BufferGeometry()
  const dustCount = lowPower ? 150 : 420
  const dustPositions = new Float32Array(dustCount * 3)
  const drand = mulberry32(777)
  for (let i = 0; i < dustCount; i++) {
    dustPositions[i * 3] = (drand() - 0.5) * 180
    dustPositions[i * 3 + 1] = drand() * 40 - 4
    dustPositions[i * 3 + 2] = (drand() - 0.5) * 100 - 10
  }
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPositions, 3))
  const dustMat = new THREE.PointsMaterial({
    color: 0x7f8cff,
    size: 0.14,
    transparent: true,
    opacity: 0.5,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  })
  scene.add(new THREE.Points(dustGeo, dustMat))

  onPointerMove = (e) => {
    pointer.x = (e.clientX / window.innerWidth) * 2 - 1
    pointer.y = (e.clientY / window.innerHeight) * 2 - 1
  }
  onPointerLeave = () => {
    pointer.x = 0
    pointer.y = 0
  }
  window.addEventListener('pointermove', onPointerMove, { passive: true })
  window.addEventListener('pointerleave', onPointerLeave)

  onResizeHandler = () => {
    if (!renderer || !camera) return
    const nw = window.innerWidth
    const nh = window.innerHeight
    camera.aspect = nw / nh
    camera.position.z = getCameraDistance()
    camera.updateProjectionMatrix()
    renderer.setSize(nw, nh)
    composer?.setSize(nw, nh)
    bloomPass?.setSize(nw, nh)
    if (reducedMotion) renderFrame()
  }
  window.addEventListener('resize', onResizeHandler)

  const renderFrame = () => {
    if (reducedMotion) {
      smoothed.x = 0
      smoothed.y = 0
    } else {
      smoothed.x += (pointer.x - smoothed.x) * 0.06
      smoothed.y += (pointer.y - smoothed.y) * 0.06
    }

    chart.rotation.y = smoothed.x * 0.11
    chart.rotation.x = smoothed.y * 0.055

    camera.position.x = smoothed.x * 1.6
    camera.position.y = 8.5 - smoothed.y * 1.1
    camera.lookAt(smoothed.x * 0.6, 3.5, 0)

    if (composer) composer.render()
    else renderer.render(scene, camera)
  }

  if (reducedMotion) {
    renderFrame()
    return
  }

  let lastFrame = 0
  const animate = (now = 0) => {
    rafId = requestAnimationFrame(animate)
    // Cap low-power devices at ~30 fps
    if (lowPower) {
      if (now - lastFrame < 32) return
      lastFrame = now
    }
    renderFrame()
  }

  rafId = requestAnimationFrame(animate)
}

const cleanup = () => {
  disposed = true
  cancelAnimationFrame(rafId)
  if (onResizeHandler) window.removeEventListener('resize', onResizeHandler)
  if (onPointerMove) window.removeEventListener('pointermove', onPointerMove)
  if (onPointerLeave) window.removeEventListener('pointerleave', onPointerLeave)
  if (renderer?.domElement && onContextLost) {
    renderer.domElement.removeEventListener('webglcontextlost', onContextLost)
  }
  if (labelsGroup) disposeObject(labelsGroup)
  if (headerSprite) disposeObject(headerSprite)
  if (scene) disposeObject(scene)
  composer?.dispose()
  renderer?.dispose()
  renderer?.domElement?.remove()
}

onMounted(() => {
  try {
    init()
  } catch (error) {
    console.warn('3D background disabled:', error)
    cleanup()
  }
})
onUnmounted(() => cleanup())
</script>
