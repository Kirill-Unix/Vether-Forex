<template>
  <div ref="container" class="fixed inset-0 z-0 pointer-events-none"></div>
</template>

<script setup>
import { ref, onMounted, onUnmounted } from 'vue'
import * as THREE from 'three'
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js'
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js'
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js'

const container = ref(null)

const GREEN = 0x0ecb81
const GREEN_LIGHT = 0x35e0a1
const RED = 0xf6465d
const BG = 0x05070d

const TRACK_HALF_W = 11.5
const CAR_Y = 0.11
const CARS_TOTAL = 8

const clamp01 = (v) => Math.max(0, Math.min(1, v))
const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3)
const easeOutBack = (t) => {
  const c1 = 1.70158
  const c3 = c1 + 1
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2)
}
const smoothstep = (t) => t * t * (3 - 2 * t)

const CHART_CFG = [
  {
    id: 'bull',
    title: 'EUR/USD · M15',
    sub: '+2.48%',
    bias: 1.9,
    seed: 7,
    accent: GREEN,
    neon: GREEN_LIGHT,
    kf: [
      { p: 0.0, pos: [-6, -2, 34], look: [0, -1, 0], roll: 0 },
      { p: 0.5, pos: [8, 5, 24], look: [2, 2, 0], roll: -0.04 },
      { p: 1.0, pos: [0, 2, 42], look: [0, 2, 0], roll: 0 },
    ],
  },
  {
    id: 'crash',
    title: 'NAS100 · M5',
    sub: '-3.12%',
    bias: -1.95,
    seed: 13,
    accent: RED,
    neon: RED,
    kf: [
      { p: 0.0, pos: [8, 6, 34], look: [0, 2, 0], roll: 0 },
      { p: 0.5, pos: [-8, -5, 24], look: [-2, -3, 0], roll: 0.04 },
      { p: 1.0, pos: [0, -2, 42], look: [0, -2, 0], roll: 0 },
    ],
  },
  {
    id: 'gold',
    title: 'XAU/USD · H1',
    sub: '+1.86%',
    bias: 1.55,
    seed: 21,
    accent: GREEN,
    neon: GREEN_LIGHT,
    kf: [
      { p: 0.0, pos: [-8, -4, 30], look: [-1, -1, 0], roll: 0.03 },
      { p: 0.5, pos: [9, 3, 22], look: [3, 1, 0], roll: -0.04 },
      { p: 1.0, pos: [0, 0, 40], look: [0, 0, 0], roll: 0 },
    ],
  },
  {
    id: 'volatility',
    title: 'GBP/USD · M5',
    sub: '±0.64%',
    bias: 0.05,
    seed: 34,
    accent: GREEN,
    neon: GREEN_LIGHT,
    kf: [
      { p: 0.0, pos: [0, 0, 40], look: [0, 0, 0], roll: 0 },
      { p: 0.5, pos: [5, -4, 26], look: [0, 0, 0], roll: -0.05 },
      { p: 1.0, pos: [-4, 3, 42], look: [0, 0, 0], roll: 0 },
    ],
  },
  {
    id: 'btc',
    title: 'BTC/USDT · H4',
    sub: '+5.42%',
    bias: 2.1,
    seed: 55,
    accent: GREEN,
    neon: GREEN_LIGHT,
    kf: [
      { p: 0.0, pos: [10, -6, 30], look: [2, 0, 0], roll: -0.03 },
      { p: 0.5, pos: [-8, 6, 24], look: [-2, 3, 0], roll: 0.04 },
      { p: 1.0, pos: [0, 3, 44], look: [0, 2, 0], roll: 0 },
    ],
  },
  {
    id: 'moon',
    title: 'VETHER/USD · 1M',
    sub: '+184.0%',
    bias: 2.05,
    seed: 77,
    accent: GREEN,
    neon: GREEN_LIGHT,
    kf: [
      { p: 0.0, pos: [-8, -2, 34], look: [2, 0, 0], roll: 0 },
      { p: 0.5, pos: [0, 8, 28], look: [8, 8, 0], roll: -0.03 },
      { p: 1.0, pos: [4, 14, 36], look: [6, 12, 0], roll: 0.02 },
    ],
  },
  {
    id: 'crash2',
    title: 'EUR/GBP · M15',
    sub: '-1.86%',
    bias: -1.85,
    seed: 91,
    accent: RED,
    neon: RED,
    kf: [
      { p: 0.0, pos: [-8, 6, 34], look: [-1, 2, 0], roll: 0 },
      { p: 0.5, pos: [8, -4, 24], look: [2, -3, 0], roll: 0.045 },
      { p: 1.0, pos: [0, -2, 42], look: [0, -2, 0], roll: 0 },
    ],
  },
  {
    id: 'side2',
    title: 'USD/JPY · H1',
    sub: '±0.38%',
    bias: 0.02,
    seed: 102,
    accent: GREEN,
    neon: GREEN_LIGHT,
    kf: [
      { p: 0.0, pos: [6, 2, 40], look: [0, 0, 0], roll: 0 },
      { p: 0.5, pos: [-5, -3, 27], look: [0, 0, 0], roll: 0.04 },
      { p: 1.0, pos: [3, 4, 42], look: [0, 0, 0], roll: 0 },
    ],
  },
]

const SAT_CFG = [
  { id: 'sat1', title: 'USD/CHF · H1', sub: '+0.42%', bias: 1.35, seed: 201, accent: GREEN, neon: GREEN_LIGHT },
  { id: 'sat2', title: 'ETH/USDT · M5', sub: '+1.28%', bias: 1.55, seed: 202, accent: GREEN, neon: GREEN_LIGHT },
  { id: 'sat3', title: 'AUD/USD · M15', sub: '-0.67%', bias: -1.4, seed: 203, accent: RED, neon: RED },
  { id: 'sat4', title: 'DXY · H4', sub: '-0.31%', bias: -1.1, seed: 204, accent: RED, neon: RED },
]

const SAT_PLACEMENTS = [
  { pos: [-37, 10, -18], rotY: 0.36, scale: 0.5 },
  { pos: [37, 9, -20], rotY: -0.36, scale: 0.5 },
  { pos: [-34, -12, -26], rotY: 0.3, scale: 0.46 },
  { pos: [34, -13, -28], rotY: -0.3, scale: 0.46 },
]

const DECK = [
  { type: 'chart', dur: 2.6 },
  { type: 'race', variant: 'wide', dur: 2.6 },
  { type: 'chart', dur: 2.6 },
  { type: 'race', variant: 'chase', dur: 2.2 },
  { type: 'chart', dur: 2.6 },
  { type: 'race', variant: 'chaseLow', dur: 2.2 },
  { type: 'chart', dur: 2.6 },
  { type: 'leaderboard', dur: 2.4 },
  { type: 'chart', dur: 2.6 },
  { type: 'race', variant: 'side', dur: 2.4 },
  { type: 'chart', dur: 2.6 },
  { type: 'race', variant: 'finish', dur: 6.0 },
  { type: 'podium', dur: 3.0 },
  { type: 'chart', moon: true, dur: 2.8 },
  { type: 'chart', dur: 2.6 },
]

let chartVariantTick = 0

const pickChartForRank = (rank) => {
  chartVariantTick++
  if (rank >= 7) return [1, 6][chartVariantTick % 2]
  if (rank >= 4) return [3, 7][chartVariantTick % 2]
  if (rank === 3) return 0
  if (rank === 2) return 2
  return 4
}

const RIVAL_DEFS = [
  { name: 'APEX', body: 0x6e1026, neon: 0xff3b5c, startGap: 0.1, baseSpeed: 0.076, lane: -7.36 },
  { name: 'NITRO', body: 0x0b3557, neon: 0x00d2ff, startGap: 0.17, baseSpeed: 0.0755, lane: -4.41 },
  { name: 'QUANT', body: 0x63500c, neon: 0xf0b90b, startGap: 0.24, baseSpeed: 0.075, lane: -1.47 },
  { name: 'TURBO', body: 0x392061, neon: 0xa55eea, startGap: 0.31, baseSpeed: 0.0745, lane: 1.47 },
  { name: 'ZENITH', body: 0x37414f, neon: 0xe8eef5, startGap: 0.38, baseSpeed: 0.074, lane: 4.41 },
  { name: 'ONYX', body: 0x5a3410, neon: 0xff8a3d, startGap: 0.45, baseSpeed: 0.0735, lane: 7.36 },
  { name: 'VORTEX', body: 0x5a1c40, neon: 0xff66c4, startGap: 0.52, baseSpeed: 0.073, lane: 10.3 },
]

const LANES = [-10.3, -7.36, -4.41, -1.47, 1.47, 4.41, 7.36, 10.3]
const LANE_CLEARANCE = 2.4

const FORWARD = new THREE.Vector3(0, 0, 1)
const CENTER15 = new THREE.Vector3(0, 0, 15)
const CENTER16 = new THREE.Vector3(0, 0, 16)

let scene, camera, renderer, composer, bloomPass, clock
let rafId
let lowPower = false
let reducedMotion = false
let onContextLost = null
let redrawFrame = null
let chartGroups = []
let satGroups = []
let particles, particleGeo, particleSpeeds
let gridFloor
let keyLight, accentLight, flashLight

let raceRoot, trackCurve
let cars = []
let trailLine, trailGeo, trailPos, trailCol
const TRAIL_COUNT = 46
const trailColorObj = new THREE.Color(GREEN)

let boardGroup, boardCanvas, boardCtx, boardTexture
let posCanvas, posCtx, posTexture, posSprite

let deckIdx = 0
let sceneTime = 0
let elapsed = 0
let flash = 0
let burst = 0
let dir = 1
let currentAccent = GREEN
let currentNeon = GREEN_LIGHT
let activeChart = null

let prevPlayerRank = 6
let lastStandingsKey = ''
let boardPulse = 0
let raceStartU = 0
let playerBoost = 0
let prevFinishU = null
let finishLeaderName = ''
let finishU = 0.02
let boardAnim = {}
let winnerBillboard = null
let winnerT = -1
let camSmoothInit = false
const camSmoothPos = new THREE.Vector3()
const camSmoothLook = new THREE.Vector3()

const mouse = { x: 0, y: 0 }
const parallax = { x: 0, y: 0 }
const tmpVec = new THREE.Vector3()
const tmpLook = new THREE.Vector3()
const tmpA = new THREE.Vector3()
const tmpB = new THREE.Vector3()
const tmpUp = new THREE.Vector3(0, 1, 0)
const tmpQ = new THREE.Quaternion()

const mulberry32 = (a) => {
  return function () {
    let t = (a += 0x6d2b79f5)
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const makeGridTexture = () => {
  const c = document.createElement('canvas')
  c.width = 2048
  c.height = 1280
  const ctx = c.getContext('2d')

  ctx.fillStyle = 'rgba(7, 12, 18, 0.88)'
  ctx.fillRect(0, 0, c.width, c.height)

  ctx.strokeStyle = 'rgba(14, 203, 129, 0.07)'
  ctx.lineWidth = 2
  for (let x = 0; x <= c.width; x += 128) {
    ctx.beginPath()
    ctx.moveTo(x, 0)
    ctx.lineTo(x, c.height)
    ctx.stroke()
  }
  for (let y = 0; y <= c.height; y += 128) {
    ctx.beginPath()
    ctx.moveTo(0, y)
    ctx.lineTo(c.width, y)
    ctx.stroke()
  }

  const grad = ctx.createLinearGradient(0, 0, 0, c.height)
  grad.addColorStop(0, 'rgba(14, 203, 129, 0.05)')
  grad.addColorStop(0.5, 'rgba(0, 0, 0, 0)')
  grad.addColorStop(1, 'rgba(246, 70, 93, 0.05)')
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, c.width, c.height)

  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 8
  return tex
}

const paintLabel = (c, title, sub) => {
  const ctx = c.getContext('2d')
  ctx.clearRect(0, 0, c.width, c.height)

  ctx.font = '700 148px "JetBrains Mono", monospace'
  ctx.fillStyle = '#d9f7ec'
  ctx.shadowColor = 'rgba(14, 203, 129, 0.9)'
  ctx.shadowBlur = 40
  ctx.fillText(title, 40, 172)

  ctx.font = '600 88px "JetBrains Mono", monospace'
  const neg = sub.includes('-')
  ctx.fillStyle = neg ? '#f6465d' : '#0ecb81'
  ctx.shadowColor = neg ? 'rgba(246,70,93,0.8)' : 'rgba(14,203,129,0.8)'
  ctx.fillText(sub, 40, 316)
}

const makeCheckerTexture = () => {
  const c = document.createElement('canvas')
  c.width = 256
  c.height = 64
  const ctx = c.getContext('2d')
  const cell = 32
  for (let y = 0; y < c.height / cell; y++) {
    for (let x = 0; x < c.width / cell; x++) {
      ctx.fillStyle = (x + y) % 2 === 0 ? '#e8eef5' : '#0a1018'
      ctx.fillRect(x * cell, y * cell, cell, cell)
    }
  }
  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

const makeBannerTexture = (text) => {
  const c = document.createElement('canvas')
  c.width = 1024
  c.height = 128
  const ctx = c.getContext('2d')
  ctx.fillStyle = '#060d14'
  ctx.fillRect(0, 0, c.width, c.height)

  const cell = 32
  for (let y = 0; y < c.height / cell; y++) {
    for (let x = 0; x < 2; x++) {
      ctx.fillStyle = (x + y) % 2 === 0 ? '#e8eef5' : '#0a1018'
      ctx.fillRect(x * cell, y * cell, cell, cell)
      ctx.fillRect(c.width - (x + 1) * cell, y * cell, cell, cell)
    }
  }

  ctx.font = '800 74px "JetBrains Mono", monospace'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillStyle = '#35e0a1'
  ctx.shadowColor = 'rgba(14,203,129,0.95)'
  ctx.shadowBlur = 26
  ctx.fillText(text, c.width / 2, c.height / 2 + 4)

  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 8
  return tex
}

const makeNameSprite = (name, hexColor) => {
  const c = document.createElement('canvas')
  c.width = 512
  c.height = 128
  const ctx = c.getContext('2d')
  ctx.font = '800 72px "JetBrains Mono", monospace'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillStyle = '#' + hexColor.toString(16).padStart(6, '0')
  ctx.shadowColor = ctx.fillStyle
  ctx.shadowBlur = 18
  ctx.fillText(name, 256, 68)
  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false })
  const sp = new THREE.Sprite(mat)
  sp.scale.set(2.8, 0.7, 1)
  sp.position.set(0, 2.7, 0)
  return sp
}

const makeCloudTexture = () => {
  const c = document.createElement('canvas')
  c.width = 256
  c.height = 256
  const ctx = c.getContext('2d')
  const g = ctx.createRadialGradient(128, 128, 10, 128, 128, 128)
  g.addColorStop(0, 'rgba(230,255,245,0.95)')
  g.addColorStop(0.45, 'rgba(190,235,220,0.55)')
  g.addColorStop(1, 'rgba(190,235,220,0)')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, 256, 256)
  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

const createCandleData = (count, bias, seed, moon = false) => {
  const rand = mulberry32(seed)
  const candles = []
  let prevClose = 0

  for (let i = 0; i < count; i++) {
    const drift = bias * 0.55
    const noiseAmp = Math.abs(bias) < 0.5 ? 2.4 : 1.5
    const delta = (rand() - 0.5) * noiseAmp + drift
    const open = prevClose
    const close = open + delta
    const bodyLow = Math.min(open, close)
    const bodyHigh = Math.max(open, close)
    const body = Math.max(Math.abs(close - open), 0.22)
    const upperWick = 0.25 + rand() * 1.1
    const lowerWick = 0.25 + rand() * 1.1

    candles.push({
      open,
      close,
      body,
      low: bodyLow - lowerWick,
      high: bodyHigh + upperWick,
      bullish: close >= open,
    })
    prevClose = close
  }

  const min = Math.min(...candles.map((c) => c.low))
  const max = Math.max(...candles.map((c) => c.high))
  const mid = (min + max) / 2
  candles.forEach((c) => {
    c.open -= mid
    c.close -= mid
    c.low -= mid
    c.high -= mid
  })
  return candles
}

const buildScenePanel = (cfg) => {
  const group = new THREE.Group()

  const W = 56
  const H = 38

  const gridTex = makeGridTexture()
  const planeGeo = new THREE.PlaneGeometry(W, H)
  const planeMat = new THREE.MeshBasicMaterial({
    map: gridTex,
    transparent: true,
    opacity: 0.96,
    side: THREE.DoubleSide,
    depthWrite: false,
  })
  const plane = new THREE.Mesh(planeGeo, planeMat)
  group.add(plane)

  const edges = new THREE.LineSegments(
    new THREE.EdgesGeometry(planeGeo),
    new THREE.LineBasicMaterial({ color: cfg.accent, transparent: true, opacity: 0.85 })
  )
  group.add(edges)

  const innerEdges = new THREE.LineSegments(
    new THREE.EdgesGeometry(new THREE.PlaneGeometry(W - 1.2, H - 1.2)),
    new THREE.LineBasicMaterial({ color: cfg.accent, transparent: true, opacity: 0.18 })
  )
  innerEdges.position.z = 0.01
  group.add(innerEdges)

  const count = 28
  const spacing = 1.75
  const candlesData = createCandleData(count, cfg.bias, cfg.seed, !!cfg.moon)

  const greenMat = new THREE.MeshStandardMaterial({
    color: GREEN,
    emissive: GREEN,
    emissiveIntensity: 1.5,
    roughness: 0.35,
    metalness: 0.25,
  })
  const redMat = new THREE.MeshStandardMaterial({
    color: RED,
    emissive: RED,
    emissiveIntensity: 1.5,
    roughness: 0.35,
    metalness: 0.25,
  })

  const unitBox = new THREE.BoxGeometry(1, 1, 1)
  const animated = []

  candlesData.forEach((c, i) => {
    const x = (i - (count - 1) / 2) * spacing
    const mat = c.bullish ? greenMat : redMat
    const delay = 0.04 + i * 0.075

    const wickLen = c.high - c.low
    const wick = new THREE.Mesh(unitBox, mat)
    wick.position.set(x, (c.high + c.low) / 2, 0.04)
    wick.scale.set(0, 0, 0)
    group.add(wick)
    animated.push({ mesh: wick, sx: 0.07, sy: wickLen, sz: 0.07, delay })

    const body = new THREE.Mesh(unitBox, mat)
    body.position.set(x, (c.open + c.close) / 2, 0.12)
    body.scale.set(0, 0, 0)
    group.add(body)
    animated.push({ mesh: body, sx: 0.8, sy: c.body, sz: 0.14, delay: delay + 0.03 })
  })

  const closePts = candlesData.map((c, i) => {
    const x = (i - (count - 1) / 2) * spacing
    return new THREE.Vector3(x, c.close, 0.35)
  })
  const curve = new THREE.CatmullRomCurve3(closePts)
  const tubeGeo = new THREE.TubeGeometry(curve, 220, 0.075, 6, false)
  const neonColor = cfg.neon
  const tubeMat = new THREE.MeshStandardMaterial({
    color: neonColor,
    emissive: neonColor,
    emissiveIntensity: 2.6,
    roughness: 0.2,
    metalness: 0.1,
  })
  const priceLine = new THREE.Mesh(tubeGeo, tubeMat)
  group.add(priceLine)
  const totalIndices = tubeGeo.index ? tubeGeo.index.count : 0
  tubeGeo.setDrawRange(0, 0)

  const last = candlesData[candlesData.length - 1]
  const dotMat = new THREE.MeshStandardMaterial({
    color: neonColor,
    emissive: neonColor,
    emissiveIntensity: 4,
  })
  const lastDot = new THREE.Mesh(new THREE.SphereGeometry(0.28, 16, 16), dotMat)
  lastDot.position.set(((count - 1) - (count - 1) / 2) * spacing, last.close, 0.38)
  lastDot.visible = false
  group.add(lastDot)

  const labelCanvas = document.createElement('canvas')
  labelCanvas.width = 2048
  labelCanvas.height = 400
  paintLabel(labelCanvas, cfg.title, cfg.sub)
  const labelTexture = new THREE.CanvasTexture(labelCanvas)
  labelTexture.colorSpace = THREE.SRGBColorSpace
  labelTexture.anisotropy = 8
  const label = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: labelTexture, transparent: true, depthWrite: false })
  )
  label.scale.set(24, 4.7, 1)
  label.position.set(-14.5, H / 2 - 4.4, 0.6)
  group.add(label)

  const scanMat = new THREE.MeshBasicMaterial({
    color: cfg.neon,
    transparent: true,
    opacity: 0.85,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  })
  const scanBar = new THREE.Mesh(new THREE.BoxGeometry(0.14, H - 3, 0.28), scanMat)
  scanBar.position.set(-26, 0, 0.55)
  scanBar.visible = false
  group.add(scanBar)

  const scanGlowMat = new THREE.MeshBasicMaterial({
    color: cfg.neon,
    transparent: true,
    opacity: 0.15,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  })
  const scanGlow = new THREE.Mesh(new THREE.PlaneGeometry(2.6, H - 3), scanGlowMat)
  scanGlow.position.z = 0.5
  scanGlow.visible = false
  group.add(scanGlow)

  let moonCurve = null
  let moonTubeGeo = null
  let moonTubeMat = null
  let moonTotal = 0
  let moonTip = null
  const clouds = []

  if (cfg.moon) {
    const lastX = (count - 1 - (count - 1) / 2) * spacing
    const lastY = last.close
    const pts = [
      new THREE.Vector3(lastX, lastY, 0.35),
      new THREE.Vector3(lastX + 2, lastY + 6, 0.35),
      new THREE.Vector3(lastX - 1, lastY + 12, 0.35),
      new THREE.Vector3(lastX + 4, lastY + 19, 0.35),
      new THREE.Vector3(lastX + 11, lastY + 27, 0.35),
      new THREE.Vector3(lastX + 19, lastY + 36, 0.35),
      new THREE.Vector3(lastX + 28, lastY + 45, 0.35),
    ]
    moonCurve = new THREE.CatmullRomCurve3(pts)
    moonTubeGeo = new THREE.TubeGeometry(moonCurve, 140, 0.11, 6, false)
    moonTotal = moonTubeGeo.index ? moonTubeGeo.index.count : 0
    moonTubeGeo.setDrawRange(0, 0)
    moonTubeMat = new THREE.MeshStandardMaterial({
      color: GREEN_LIGHT,
      emissive: GREEN_LIGHT,
      emissiveIntensity: 3.2,
      roughness: 0.2,
      metalness: 0.1,
    })
    group.add(new THREE.Mesh(moonTubeGeo, moonTubeMat))

    moonTip = new THREE.Mesh(
      new THREE.SphereGeometry(0.34, 14, 12),
      new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: GREEN_LIGHT, emissiveIntensity: 4 })
    )
    moonTip.visible = false
    group.add(moonTip)

    const cloudTex = makeCloudTexture()
    for (let i = 0; i < 16; i++) {
      const mat = new THREE.SpriteMaterial({
        map: cloudTex,
        transparent: true,
        opacity: 0.3 + Math.random() * 0.2,
        depthWrite: false,
      })
      const sp = new THREE.Sprite(mat)
      const cx = -4 + Math.random() * 42
      const cy = 10 + Math.random() * 38
      sp.position.set(cx, cy, 1.4)
      const s = 10 + Math.random() * 10
      sp.scale.set(s * 1.5, s, 1)
      sp.userData = {
        baseX: cx,
        speed: 0.3 + Math.random() * 0.5,
        phase: Math.random() * Math.PI * 2,
      }
      group.add(sp)
      clouds.push(sp)
    }
  }

  group.userData = {
    cfg,
    candles: animated,
    tubeGeo,
    tubeMat,
    totalIndices,
    dot: lastDot,
    dotMat,
    greenMat,
    redMat,
    scanBar,
    scanGlow,
    scanMat,
    labelCanvas,
    labelTexture,
    moonCurve,
    moonTubeGeo,
    moonTubeMat,
    moonTotal,
    moonTip,
    clouds,
    lastDelay: 0.04 + (count - 1) * 0.075,
    accent: cfg.accent,
    neon: cfg.neon,
  }

  return group
}

const resetScene = (g) => {
  const ud = g.userData
  ud.candles.forEach((c) => c.mesh.scale.set(0, 0, 0))
  ud.tubeGeo.setDrawRange(0, 0)
  ud.dot.visible = false
  ud.dot.scale.setScalar(1)
  ud.scanBar.visible = false
  ud.scanGlow.visible = false
  ud.greenMat.emissiveIntensity = 1.5
  ud.redMat.emissiveIntensity = 1.5
  if (ud.moonTubeGeo) {
    ud.moonTubeGeo.setDrawRange(0, 0)
    ud.moonTip.visible = false
  }
  g.scale.setScalar((ud.baseScale || 1) * 0.94)
  g.rotation.set(0, ud.baseRotY || 0, 0)
  if (ud.basePos) g.position.copy(ud.basePos)
  else g.position.set(0, 0, 0)
}

const createSatellites = () => {
  SAT_CFG.forEach((cfg, i) => {
    const g = buildScenePanel(cfg)
    const pl = SAT_PLACEMENTS[i]
    g.userData.basePos = new THREE.Vector3(...pl.pos)
    g.userData.baseRotY = pl.rotY
    g.userData.baseScale = pl.scale
    g.position.copy(g.userData.basePos)
    g.rotation.y = pl.rotY
    g.scale.setScalar(pl.scale)
    g.visible = false
    scene.add(g)
    satGroups.push(g)
  })
}

const createParticles = () => {
  const count = lowPower ? 500 : 1800
  const positions = new Float32Array(count * 3)
  const colors = new Float32Array(count * 3)
  particleSpeeds = new Float32Array(count)

  const cGreen = new THREE.Color(GREEN)
  const cRed = new THREE.Color(RED)
  const cTeal = new THREE.Color(GREEN_LIGHT)

  for (let i = 0; i < count; i++) {
    const i3 = i * 3
    const radius = 10 + Math.random() * 70
    const theta = Math.random() * Math.PI * 2
    positions[i3] = Math.cos(theta) * radius
    positions[i3 + 1] = (Math.random() - 0.5) * 70
    positions[i3 + 2] = Math.sin(theta) * radius - 12

    const r = Math.random()
    const col = r < 0.62 ? cGreen : r < 0.82 ? cRed : cTeal
    colors[i3] = col.r
    colors[i3 + 1] = col.g
    colors[i3 + 2] = col.b

    particleSpeeds[i] = 0.3 + Math.random() * 1.8
  }

  particleGeo = new THREE.BufferGeometry()
  particleGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3))
  particleGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3))

  const mat = new THREE.PointsMaterial({
    size: 0.36,
    vertexColors: true,
    transparent: true,
    opacity: 0.85,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    sizeAttenuation: true,
  })

  particles = new THREE.Points(particleGeo, mat)
  scene.add(particles)
}


const createGrandstand = (length = 80) => {
  const g = new THREE.Group()
  const rows = 7
  const rowDepth = 2.4
  const rowH = 1.2

  const concreteMat = new THREE.MeshStandardMaterial({
    color: 0x2b3f57,
    roughness: 0.72,
    metalness: 0.18,
  })
  const steelMat = new THREE.MeshStandardMaterial({
    color: 0x38506b,
    roughness: 0.45,
    metalness: 0.5,
  })
  const trimMat = new THREE.MeshBasicMaterial({ color: GREEN_LIGHT })

  for (let r = 0; r < rows; r++) {
    const h = (r + 1) * rowH
    const step = new THREE.Mesh(new THREE.BoxGeometry(length, rowH, rowDepth), concreteMat)
    step.position.set(0, h / 2, r * rowDepth)
    g.add(step)
  }

  const totalDepth = rows * rowDepth
  const totalH = rows * rowH

  const backWall = new THREE.Mesh(new THREE.BoxGeometry(length + 0.6, totalH + 1.6, 0.8), concreteMat)
  backWall.position.set(0, (totalH + 1.6) / 2, totalDepth - rowDepth / 2 - 0.1)
  g.add(backWall)

  ;[-1, 1].forEach((sx) => {
    const sideWall = new THREE.Mesh(new THREE.BoxGeometry(0.8, totalH + 1.6, totalDepth), concreteMat)
    sideWall.position.set(sx * (length / 2 + 0.1), (totalH + 1.6) / 2, totalDepth / 2 - rowDepth / 2)
    g.add(sideWall)
  })

  const frontWall = new THREE.Mesh(new THREE.BoxGeometry(length, 2.6, 0.45), steelMat)
  frontWall.position.set(0, 1.3, -rowDepth / 2 - 0.35)
  g.add(frontWall)

  const frontStrip = new THREE.Mesh(new THREE.BoxGeometry(length - 0.4, 0.22, 0.3), trimMat)
  frontStrip.position.set(0, 2.72, -rowDepth / 2 - 0.35)
  g.add(frontStrip)

  const seatCount = 1400
  const crowdGeo = new THREE.BoxGeometry(0.6, 0.8, 0.45)
  const crowdMat = new THREE.MeshBasicMaterial({ color: 0xffffff })
  const crowd = new THREE.InstancedMesh(crowdGeo, crowdMat, seatCount)
  const dummy = new THREE.Object3D()
  const palette = [0x0ecb81, 0xf6465d, 0x35e0a1, 0xf0b90b, 0xa55eea, 0x00d2ff, 0xe8eef5, 0xff8a3d, 0xff66c4]
  const col = new THREE.Color()

  for (let i = 0; i < seatCount; i++) {
    const r = Math.floor(Math.random() * rows)
    const x = (Math.random() - 0.5) * (length - 4)
    const y = (r + 1) * rowH + 0.42
    const z = r * rowDepth + (Math.random() - 0.5) * 0.7

    dummy.position.set(x, y, z)
    dummy.rotation.set(0, Math.random() * 0.6 - 0.3, 0)
    dummy.scale.set(0.8 + Math.random() * 0.45, 0.8 + Math.random() * 0.35, 1)
    dummy.updateMatrix()
    crowd.setMatrixAt(i, dummy.matrix)

    col.setHex(palette[Math.floor(Math.random() * palette.length)])
    col.multiplyScalar(0.65 + Math.random() * 0.5)
    crowd.setColorAt(i, col)
  }
  crowd.instanceMatrix.needsUpdate = true
  if (crowd.instanceColor) crowd.instanceColor.needsUpdate = true
  g.add(crowd)

  const roofY = totalH + 4.4
  const roof = new THREE.Mesh(
    new THREE.BoxGeometry(length + 5, 0.55, totalDepth + 6),
    steelMat
  )
  roof.position.set(0, roofY, totalDepth / 2 - rowDepth / 2)
  g.add(roof)

  const roofTrim = new THREE.Mesh(new THREE.BoxGeometry(length + 4, 0.18, 0.35), trimMat)
  roofTrim.position.set(0, roofY - 0.36, -rowDepth / 2 - 2.2)
  g.add(roofTrim)

  ;[-length / 2 - 1.6, length / 2 + 1.6].forEach((x) => {
    const tower = new THREE.Mesh(new THREE.BoxGeometry(1.0, roofY, 1.0), steelMat)
    tower.position.set(x, roofY / 2, totalDepth - rowDepth / 2 - 1.2)
    g.add(tower)
  })

  return g
}

const createGantry = () => {
  const u0 = finishU
  const p = trackCurve.getPointAt(u0)
  const t = trackCurve.getTangentAt(u0)

  const g = new THREE.Group()
  g.position.copy(p)
  g.rotation.y = Math.atan2(t.x, t.z)

  const pillarMat = new THREE.MeshStandardMaterial({
    color: 0x16202c,
    metalness: 0.6,
    roughness: 0.4,
    emissive: 0x081a12,
    emissiveIntensity: 0.4,
  })

  const halfSpan = TRACK_HALF_W + 2.6
  ;[-halfSpan, halfSpan].forEach((x) => {
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.9, 12.5, 0.9), pillarMat)
    pillar.position.set(x, 6.25, 0)
    g.add(pillar)
  })

  const beam = new THREE.Mesh(new THREE.BoxGeometry(halfSpan * 2 + 1.0, 1.7, 1.6), pillarMat)
  beam.position.set(0, 12.5, 0)
  g.add(beam)

  const bannerTex = makeBannerTexture('VETHER GP')
  const bannerMat = new THREE.MeshBasicMaterial({ map: bannerTex, transparent: true })
  const bGeo = new THREE.PlaneGeometry(halfSpan * 2 - 1.6, 1.8)

  const banner1 = new THREE.Mesh(bGeo, bannerMat)
  banner1.position.set(0, 11.6, 0.82)
  g.add(banner1)

  const banner2 = new THREE.Mesh(bGeo, bannerMat)
  banner2.position.set(0, 11.6, -0.82)
  banner2.rotation.y = Math.PI
  g.add(banner2)

  const checkerTex = makeCheckerTexture()
  const startLine = new THREE.Mesh(
    new THREE.PlaneGeometry(TRACK_HALF_W * 2, 3.0),
    new THREE.MeshBasicMaterial({ map: checkerTex })
  )
  startLine.rotation.x = -Math.PI / 2
  startLine.position.set(0, 0.05, 0)
  g.add(startLine)

  raceRoot.add(g)
}

const findFinishU = () => {
  let best = 0.02
  let bestScore = Infinity
  const samples = 240
  for (let i = 0; i < samples; i++) {
    const u = i / samples
    let score = 0
    let prev = trackCurve.getTangentAt(u)
    for (let k = 1; k <= 10; k++) {
      const cur = trackCurve.getTangentAt((u + k * 0.006) % 1)
      score += Math.abs(prev.x * cur.z - prev.z * cur.x)
      prev = cur
    }
    prev = trackCurve.getTangentAt(u)
    for (let k = 1; k <= 10; k++) {
      const cur = trackCurve.getTangentAt((u - k * 0.006 + 1) % 1)
      score += Math.abs(prev.x * cur.z - prev.z * cur.x)
      prev = cur
    }
    if (score < bestScore) {
      bestScore = score
      best = u
    }
  }
  return best
}

const createTrack = () => {
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(2600, 2600),
    new THREE.MeshBasicMaterial({ color: 0x060c13 })
  )
  ground.rotation.x = -Math.PI / 2
  ground.position.y = -0.05
  raceRoot.add(ground)

  const groundGrid = new THREE.GridHelper(2600, 170, 0x0f5b46, 0x0b1a18)
  groundGrid.position.y = 0.005
  groundGrid.material.transparent = true
  groundGrid.material.opacity = 0.26
  raceRoot.add(groundGrid)

  const pts = [
    [267, 0, 62],
    [229, 0, 121],
    [149, 0, 149],
    [43, 0, 130],
    [-68, 0, 136],
    [-183, 0, 133],
    [-260, 0, 65],
    [-276, 0, -50],
    [-214, 0, -143],
    [-96, 0, -180],
    [40, 0, -167],
    [170, 0, -143],
    [257, 0, -68],
    [279, 0, 3],
  ].map(([x, y, z]) => new THREE.Vector3(x, y, z))

  trackCurve = new THREE.CatmullRomCurve3(pts, true, 'catmullrom', 0.5)
  finishU = findFinishU()

  const N = 720
  const halfW = TRACK_HALF_W

  const buildRibbon = (inner, outer, yLift, colorsFn) => {
    const posArr = new Float32Array((N + 1) * 2 * 3)
    const colArr = colorsFn ? new Float32Array((N + 1) * 2 * 3) : null
    const idxArr = []

    for (let i = 0; i <= N; i++) {
      const u = i / N
      const p = trackCurve.getPointAt(u)
      const t = trackCurve.getTangentAt(u)
      tmpA.crossVectors(t, tmpUp).normalize()

      const a = p.clone().addScaledVector(tmpA, inner)
      const b = p.clone().addScaledVector(tmpA, outer)

      posArr.set([a.x, a.y + yLift, a.z, b.x, b.y + yLift, b.z], i * 6)

      if (colArr) {
        const c = colorsFn(i)
        colArr.set([c[0], c[1], c[2], c[0], c[1], c[2]], i * 6)
      }

      if (i < N) {
        const aI = i * 2
        const bI = aI + 1
        const cI = aI + 2
        const dI = aI + 3
        idxArr.push(aI, cI, bI, bI, cI, dI)
      }
    }

    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.BufferAttribute(posArr, 3))
    if (colArr) geo.setAttribute('color', new THREE.BufferAttribute(colArr, 3))
    geo.setIndex(idxArr)
    return geo
  }

  const asphalt = new THREE.Mesh(
    buildRibbon(-halfW, halfW, 0, null),
    new THREE.MeshBasicMaterial({ color: 0x0a141d, transparent: true, opacity: 0.96, side: THREE.DoubleSide })
  )
  raceRoot.add(asphalt)

  const kerbColors = (i) => {
    const seg = Math.floor(i / 4) % 2 === 0
    return seg ? [0.96, 0.24, 0.36] : [0.92, 0.95, 0.98]
  }
  ;[
    [halfW, halfW + 1.3],
    [-halfW - 1.3, -halfW],
  ].forEach(([a, b]) => {
    const kerb = new THREE.Mesh(
      buildRibbon(a, b, 0.02, kerbColors),
      new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide })
    )
    raceRoot.add(kerb)
  })

  const centerLine = new THREE.Mesh(
    new THREE.TubeGeometry(trackCurve, 640, 0.09, 5, true),
    new THREE.MeshBasicMaterial({ color: 0x1a4a56 })
  )
  raceRoot.add(centerLine)

  createGantry()

  const standCount = 12
  const standDist = TRACK_HALF_W + 8.5
  for (let i = 0; i < standCount; i++) {
    const u = (i / standCount + 0.02) % 1
    const p = trackCurve.getPointAt(u)
    const t = trackCurve.getTangentAt(u)

    const normal = new THREE.Vector3().crossVectors(t, tmpUp).normalize()
    if (normal.x * p.x + normal.z * p.z < 0) normal.negate()

    const len = i % 2 === 0 ? 86 : 78
    const stand = createGrandstand(len)
    stand.position.set(p.x + normal.x * standDist, 0, p.z + normal.z * standDist)
    stand.rotation.y = Math.atan2(normal.x, normal.z)
    raceRoot.add(stand)

    const pole = new THREE.Mesh(
      new THREE.BoxGeometry(0.8, 30, 0.8),
      new THREE.MeshStandardMaterial({ color: 0x2b3f57, metalness: 0.5, roughness: 0.4 })
    )
    const p2 = p.clone().addScaledVector(normal, standDist - 4)
    pole.position.set(p2.x, 15, p2.z)
    raceRoot.add(pole)

    const lamp = new THREE.Mesh(
      new THREE.SphereGeometry(1.3, 12, 10),
      new THREE.MeshBasicMaterial({ color: 0xeafff5 })
    )
    lamp.position.set(p2.x, 30.6, p2.z)
    raceRoot.add(lamp)
  }
}

const buildCar = (bodyHex, neonHex, isPlayer) => {
  const g = new THREE.Group()
  const wheels = []

  const bodyMat = new THREE.MeshStandardMaterial({
    color: bodyHex,
    metalness: 0.8,
    roughness: 0.32,
    emissive: bodyHex,
    emissiveIntensity: 0.35,
  })
  const neonMat = new THREE.MeshStandardMaterial({
    color: neonHex,
    emissive: neonHex,
    emissiveIntensity: 2.6,
    roughness: 0.25,
  })
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x0c0f14, roughness: 0.9, metalness: 0.1 })
  const lampMat = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xdfffe9, emissiveIntensity: 3 })
  const tailMat = new THREE.MeshStandardMaterial({ color: RED, emissive: RED, emissiveIntensity: 3.5 })

  const plank = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.16, 4.6), bodyMat)
  plank.position.y = 0.18
  g.add(plank)

  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.55, 1.5, 10), bodyMat)
  nose.rotation.x = Math.PI / 2
  nose.position.set(0, 0.28, 2.75)
  g.add(nose)

  const cockpit = new THREE.Mesh(new THREE.SphereGeometry(0.5, 16, 12), bodyMat)
  cockpit.scale.set(0.8, 0.65, 1.6)
  cockpit.position.set(0, 0.42, -0.25)
  g.add(cockpit)

  const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 10), neonMat)
  helmet.position.set(0, 0.62, -0.2)
  g.add(helmet)

  ;[-1, 1].forEach((sx) => {
    const pod = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.3, 2.2), bodyMat)
    pod.position.set(sx * 0.85, 0.24, -0.35)
    g.add(pod)

    const strip = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.06, 1.7), neonMat)
    strip.position.set(sx * 1.1, 0.36, -0.35)
    g.add(strip)
  })

  const frontWing = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.08, 0.55), neonMat)
  frontWing.position.set(0, 0.12, 2.55)
  g.add(frontWing)

  const rearWing = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.1, 0.5), neonMat)
  rearWing.position.set(0, 0.95, -2.15)
  g.add(rearWing)
  ;[-0.95, 0.95].forEach((sx) => {
    const support = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.75, 0.3), bodyMat)
    support.position.set(sx, 0.58, -2.15)
    g.add(support)
  })

  const tailLight = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.1, 0.08), tailMat)
  tailLight.position.set(0, 0.42, -2.42)
  g.add(tailLight)

  ;[-1, 1].forEach((sx) => {
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 8), lampMat)
    lamp.position.set(sx * 0.45, 0.3, 2.3)
    g.add(lamp)
  })

  const wheelGeo = new THREE.CylinderGeometry(0.46, 0.46, 0.42, 18)
  const rimGeo = new THREE.CylinderGeometry(0.22, 0.22, 0.44, 12)
  ;[
    [1.02, 0.36, 1.4],
    [-1.02, 0.36, 1.4],
    [1.02, 0.36, -1.4],
    [-1.02, 0.36, -1.4],
  ].forEach(([x, y, z]) => {
    const pivot = new THREE.Group()
    pivot.position.set(x, y, z)
    const tire = new THREE.Mesh(wheelGeo, tireMat)
    tire.rotation.z = Math.PI / 2
    pivot.add(tire)
    const rim = new THREE.Mesh(rimGeo, neonMat)
    rim.rotation.z = Math.PI / 2
    pivot.add(rim)
    g.add(pivot)
    wheels.push(pivot)
  })

  if (isPlayer) {
    const carLight = new THREE.PointLight(GREEN, 18, 20, 1.8)
    carLight.position.set(0, 0.3, 0)
    g.add(carLight)
  }

  g.scale.setScalar(1.05)

  return { group: g, wheels }
}

const createCars = () => {
  cars = []

  const playerDef = {
    name: 'VETHER',
    body: 0x0a3a28,
    neon: GREEN_LIGHT,
    startGap: 0,
    baseSpeed: 0.0785,
    lane: -10.3,
    isPlayer: true,
  }

  const allDefs = [...RIVAL_DEFS.map((d) => ({ ...d, isPlayer: false })), playerDef]

  allDefs.forEach((def) => {
    const { group, wheels } = buildCar(def.body, def.neon, def.isPlayer)
    raceRoot.add(group)

    const nameSprite = makeNameSprite(def.name, def.isPlayer ? 0x35e0a1 : def.neon)
    group.add(nameSprite)

    const car = {
      name: def.name,
      isPlayer: !!def.isPlayer,
      lane: def.lane,
      laneHome: def.lane,
      laneCur: def.lane,
      laneTarget: def.lane,
      laneTimer: 0,
      baseSpeed: def.baseSpeed,
      startGap: def.startGap,
      dist: 0,
      quat: new THREE.Quaternion(),
      bank: 0,
      group,
      wheels,
    }

    if (def.isPlayer) {
      posCanvas = document.createElement('canvas')
      posCanvas.width = 256
      posCanvas.height = 128
      posCtx = posCanvas.getContext('2d')
      posTexture = new THREE.CanvasTexture(posCanvas)
      posTexture.colorSpace = THREE.SRGBColorSpace
      posSprite = new THREE.Sprite(
        new THREE.SpriteMaterial({ map: posTexture, transparent: true, depthWrite: false })
      )
      posSprite.scale.set(3.4, 1.7, 1)
      posSprite.position.set(0, 3.9, 0)
      group.add(posSprite)
    }

    cars.push(car)
  })

  trailPos = new Float32Array(TRAIL_COUNT * 3)
  trailCol = new Float32Array(TRAIL_COUNT * 3)
  trailGeo = new THREE.BufferGeometry()
  trailGeo.setAttribute('position', new THREE.BufferAttribute(trailPos, 3))
  trailGeo.setAttribute('color', new THREE.BufferAttribute(trailCol, 3))
  trailLine = new THREE.Line(
    trailGeo,
    new THREE.LineBasicMaterial({
      vertexColors: true,
      transparent: true,
      opacity: 0.95,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  )
  trailLine.frustumCulled = false
  raceRoot.add(trailLine)

  resetRace()
}

const resetRace = () => {
  playerBoost = 0
  cars.forEach((c) => {
    c.dist = c.isPlayer ? 0 : c.startGap
    c.laneCur = c.laneHome
    c.laneTarget = c.laneHome
    c.laneTimer = 0
    c.bank = 0
  })
  prevPlayerRank = cars.length
  lastStandingsKey = ''

  const standings = computeStandings()
  drawBoard(standings)
  if (posCtx) drawPositionBadge(CARS_TOTAL)
  lastStandingsKey = standings.map((c) => c.name).join(',')
  positionAllCars()
}

const setupFinishPack = () => {
  const player = cars.find((c) => c.isPlayer)
  const rivals = cars.filter((c) => !c.isPlayer).sort((a, b) => b.dist - a.dist)

  const baseLap = Math.floor(Math.max(...cars.map((c) => c.dist)))
  const startU = (finishU - 0.324 + 1) % 1
  const leaderDist = baseLap + startU

  rivals[0].dist = leaderDist
  player.dist = leaderDist - 0.04
  finishLeaderName = rivals[0].name

  for (let i = 1; i < rivals.length; i++) {
    rivals[i].dist = player.dist - 0.010 - (i - 1) * 0.007
  }

  cars.forEach((c) => {
    c.laneTarget = c.laneHome
    c.laneTimer = 0
  })

  lastStandingsKey = ''
  prevPlayerRank = getPlayerRank()
  drawPositionBadge(prevPlayerRank)
  drawBoard(computeStandings(), false)
}

const computeStandings = () => {
  return [...cars].sort((a, b) => b.dist - a.dist)
}

const getPlayerRank = () => {
  return computeStandings().findIndex((c) => c.isPlayer) + 1
}

const drawPositionBadge = (rank) => {
  if (!posCtx) return
  posCtx.clearRect(0, 0, 256, 128)
  posCtx.font = '800 92px "JetBrains Mono", monospace'
  posCtx.textAlign = 'center'
  posCtx.textBaseline = 'middle'
  posCtx.fillStyle = rank === 1 ? '#f0b90b' : '#35e0a1'
  posCtx.shadowColor = rank === 1 ? 'rgba(240,185,9,0.9)' : 'rgba(14,203,129,0.9)'
  posCtx.shadowBlur = 26
  posCtx.fillText('P' + rank, 128, 66)
  posTexture.needsUpdate = true
}

const positionCar = (c, dt) => {
  const u = ((c.dist % 1) + 1) % 1
  const p = trackCurve.getPointAt(u)
  const t = trackCurve.getTangentAt(u)

  c.laneCur += (c.laneTarget - c.laneCur) * Math.min(1, dt * 5)

  tmpA.crossVectors(t, tmpUp).normalize()
  c.group.position.set(p.x + tmpA.x * c.laneCur, CAR_Y, p.z + tmpA.z * c.laneCur)

  tmpB.set(t.x, 0, t.z).normalize()
  tmpQ.setFromUnitVectors(FORWARD, tmpB)
  c.quat.copy(tmpQ)
  c.group.quaternion.copy(c.quat)

  const spin = dt * 55 * (1 + (c.isPlayer ? burst * 0.8 : 0))
  c.wheels.forEach((w) => {
    w.rotation.x += spin
  })
}

const laneIsFree = (car, lane) => {
  for (const o of cars) {
    if (o === car) continue
    if (
      Math.abs(o.dist - car.dist) < 0.033 &&
      (Math.abs(o.laneTarget - lane) < LANE_CLEARANCE || Math.abs(o.laneCur - lane) < LANE_CLEARANCE)
    ) {
      return false
    }
  }
  return true
}

const updateLanes = (dt) => {
  cars.forEach((c) => {
    if (c.laneTimer > 0) c.laneTimer -= dt

    let blocked = false
    for (const o of cars) {
      if (o === c) continue
      const ahead = o.dist - c.dist
      if (
        ahead > 0 &&
        ahead < 0.032 &&
        (Math.abs(o.laneTarget - c.laneTarget) < LANE_CLEARANCE ||
          Math.abs(o.laneCur - c.laneCur) < LANE_CLEARANCE)
      ) {
        blocked = true
        break
      }
    }

    if (c.laneTimer <= 0 && blocked) {
      let best = null
      let bestDiff = Infinity
      for (const lane of LANES) {
        if (Math.abs(lane - c.laneTarget) < 0.1) continue
        if (!laneIsFree(c, lane)) continue
        const diff = Math.abs(lane - c.laneCur)
        if (diff < bestDiff) {
          bestDiff = diff
          best = lane
        }
      }
      if (best !== null) {
        c.laneTarget = best
        c.laneTimer = 0.55
      }
    } else if (c.laneTimer <= 0 && !blocked && c.laneTarget !== c.laneHome && laneIsFree(c, c.laneHome)) {
      c.laneTarget = c.laneHome
      c.laneTimer = 0.6
    }
  })
}

const MIN_GAP = 0.0085
const enforceSpacing = () => {
  const sorted = [...cars].sort((a, b) => b.dist - a.dist)
  for (let i = 1; i < sorted.length; i++) {
    const behind = sorted[i]
    for (let j = 0; j < i; j++) {
      const front = sorted[j]
      const gap = front.dist - behind.dist
      if (gap < MIN_GAP && gap > -MIN_GAP && Math.abs(front.laneCur - behind.laneCur) < LANE_CLEARANCE) {
        behind.dist = front.dist - MIN_GAP
      }
    }
  }
}

const positionAllCars = () => {
  cars.forEach((c) => positionCar(c, 0))
}

const getNearestAhead = () => {
  const player = cars.find((c) => c.isPlayer)
  let best = null
  let bestGap = Infinity
  cars.forEach((c) => {
    if (c.isPlayer) return
    const gap = c.dist - player.dist
    if (gap > 0.0005 && gap < bestGap) {
      bestGap = gap
      best = c
    }
  })
  return best ? { car: best, gap: bestGap } : null
}

const updateRaceWorld = (dt) => {
  const item = DECK[deckIdx]
  const player = cars.find((c) => c.isPlayer)
  const visible = raceRoot.visible

  const isFinish = item.type === 'race' && item.variant === 'finish'

  let targetBoost = 0
  if (!isFinish && (item.type === 'race' || item.type === 'leaderboard')) {
    const ahead = getNearestAhead()
    if (ahead) {
      const remaining = Math.max(0.45, item.dur - sceneTime)
      const closeRate = (ahead.gap / remaining) * 1.2
      targetBoost = Math.min(0.02, closeRate)
    }
  }

  const maxDelta = 0.03 * dt
  playerBoost += THREE.MathUtils.clamp(targetBoost - playerBoost, -maxDelta, maxDelta)

  updateLanes(dt)

  cars.forEach((c) => {
    let sp
    if (isFinish) {
      sp = c.isPlayer ? 0.0925 : c.name === finishLeaderName ? 0.0745 : c.baseSpeed
    } else {
      sp = c.baseSpeed
      if (c.isPlayer) sp = c.baseSpeed + playerBoost
    }
    c.dist += sp * dt
  })

  enforceSpacing()

  cars.forEach((c) => positionCar(c, dt))

  if (visible) {
    trailColorObj.setHex(currentNeon)
    const pu = ((player.dist % 1) + 1) % 1
    for (let i = 0; i < TRAIL_COUNT; i++) {
      const u = ((pu - i * 0.0026) % 1 + 1) % 1
      const tp = trackCurve.getPointAt(u)
      const tt = trackCurve.getTangentAt(u)
      tmpA.crossVectors(tt, tmpUp).normalize()
      trailPos[i * 3] = tp.x + tmpA.x * player.laneCur
      trailPos[i * 3 + 1] = 0.55
      trailPos[i * 3 + 2] = tp.z + tmpA.z * player.laneCur

      const f = Math.pow(1 - i / TRAIL_COUNT, 2.2)
      trailCol[i * 3] = trailColorObj.r * f
      trailCol[i * 3 + 1] = trailColorObj.g * f
      trailCol[i * 3 + 2] = trailColorObj.b * f
    }
    trailGeo.attributes.position.needsUpdate = true
    trailGeo.attributes.color.needsUpdate = true
  }

  const standings = computeStandings()
  const key = standings.map((c) => c.name).join(',')
  const rank = standings.findIndex((c) => c.isPlayer) + 1

  if (key !== lastStandingsKey) {
    lastStandingsKey = key
    if (!boardGroup.visible) {
      drawBoard(standings, DECK[deckIdx].type === 'podium')
    }

    if (rank < prevPlayerRank) {
      if (visible) {
        flash = Math.max(flash, 0.85)
        burst = Math.max(burst, 0.75)
        boardPulse = 1
      }
      drawPositionBadge(rank)
    }
    prevPlayerRank = rank
  }

  if (item.type === 'race' && item.variant === 'finish') {
    const curU = ((player.dist % 1) + 1) % 1
    if (prevFinishU !== null) {
      let crossed = false
      if (curU >= prevFinishU) {
        crossed = prevFinishU < finishU && curU >= finishU
      } else {
        crossed = prevFinishU < finishU || curU >= finishU
      }
      if (crossed && winnerT < 0 && rank === 1) {
        winnerT = 0
        if (winnerBillboard) winnerBillboard.visible = true
        flash = Math.max(flash, 1)
        burst = Math.max(burst, 1)
      }
    }
    prevFinishU = curU
  }
  if (winnerT >= 0) winnerT += dt
}


const roundedRectPath = (ctx, x, y, w, h, r) => {
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.arcTo(x + w, y, x + w, y + h, r)
  ctx.arcTo(x + w, y + h, x, y + h, r)
  ctx.arcTo(x, y + h, x, y, r)
  ctx.arcTo(x, y, x + w, y, r)
  ctx.closePath()
}

const drawBoard = (standings, podium = false, rowPos = null) => {
  if (!boardCtx || !standings) return
  const ctx = boardCtx
  const W = 1024
  const H = 640

  ctx.clearRect(0, 0, W, H)

  ctx.fillStyle = 'rgba(6, 12, 19, 0.97)'
  roundedRectPath(ctx, 0, 0, W, H, 28)
  ctx.fill()

  ctx.strokeStyle = 'rgba(14, 203, 129, 0.55)'
  ctx.lineWidth = 3
  roundedRectPath(ctx, 6, 6, W - 12, H - 12, 24)
  ctx.stroke()

  ctx.fillStyle = podium ? '#f0b90b' : '#8b9bb0'
  ctx.font = '600 28px "JetBrains Mono", monospace'
  ctx.fillText(podium ? 'VETHER GP — PODIUM' : 'VETHER GP — STANDINGS', 44, 62)

  ctx.textAlign = 'right'
  ctx.fillStyle = '#0ecb81'
  ctx.fillText('LAP 18 / 24', W - 44, 62)
  ctx.textAlign = 'left'

  const rows = standings.length
  const top = 88
  const gap = 7
  const rowH = Math.min(72, Math.floor((636 - top - gap * (rows - 1)) / rows))
  const fMain = Math.round(rowH * 0.48)
  const fSmall = Math.round(rowH * 0.34)
  const leaderDist = standings[0].dist

  for (let i = 0; i < rows; i++) {
    const car = standings[i]
    const pos = i + 1
    const animIndex = rowPos && rowPos[car.name] !== undefined ? rowPos[car.name] : i
    const y = top + animIndex * (rowH + gap)
    const isPlayer = car.isPlayer

    if (isPlayer) {
      const grd = ctx.createLinearGradient(40, 0, W - 40, 0)
      grd.addColorStop(0, 'rgba(14, 203, 129, 0.32)')
      grd.addColorStop(1, 'rgba(14, 203, 129, 0.06)')
      ctx.fillStyle = grd
      ctx.strokeStyle = '#0ecb81'
    } else if (pos === 1) {
      ctx.fillStyle = 'rgba(240, 185, 9, 0.10)'
      ctx.strokeStyle = 'rgba(240, 185, 9, 0.5)'
    } else {
      ctx.fillStyle = 'rgba(255,255,255,0.035)'
      ctx.strokeStyle = 'rgba(28, 42, 58, 0.9)'
    }

    ctx.lineWidth = isPlayer ? 3 : 1.5
    roundedRectPath(ctx, 40, y, W - 80, rowH, 14)
    ctx.fill()
    ctx.stroke()

    const baseY = y + rowH / 2 + fMain * 0.36

    ctx.font = `700 ${fMain}px "JetBrains Mono", monospace`
    ctx.fillStyle = isPlayer ? '#35e0a1' : pos === 1 ? '#f0b90b' : '#8b9bb0'
    ctx.fillText('P' + pos, 62, baseY)

    ctx.fillStyle = isPlayer ? '#eafff5' : '#c8d4e2'
    ctx.fillText(car.name, 150, baseY)

    ctx.textAlign = 'right'
    if (pos === 1) {
      ctx.fillStyle = isPlayer ? '#0ecb81' : '#f0b90b'
      ctx.font = `700 ${fSmall}px "JetBrains Mono", monospace`
      ctx.fillText(isPlayer ? (podium ? '★ WINNER ★' : '★ LEADER') : 'LEADER', W - 62, baseY)
    } else {
      const gapSec = (leaderDist - car.dist) * 7.0
      ctx.font = `600 ${fSmall}px "JetBrains Mono", monospace`
      ctx.fillStyle = isPlayer ? '#35e0a1' : '#8b9bb0'
      ctx.fillText('+' + gapSec.toFixed(2) + 's', W - 62, baseY)
    }
    ctx.textAlign = 'left'
  }

  boardTexture.needsUpdate = true
}

const createBoard = () => {
  boardGroup = new THREE.Group()

  boardCanvas = document.createElement('canvas')
  boardCanvas.width = 1024
  boardCanvas.height = 640
  boardCtx = boardCanvas.getContext('2d')

  boardTexture = new THREE.CanvasTexture(boardCanvas)
  boardTexture.colorSpace = THREE.SRGBColorSpace
  boardTexture.anisotropy = 8

  const geo = new THREE.PlaneGeometry(36, 22.5)
  const mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: boardTexture, transparent: true }))
  boardGroup.add(mesh)

  boardGroup.add(
    new THREE.LineSegments(
      new THREE.EdgesGeometry(geo),
      new THREE.LineBasicMaterial({ color: GREEN_LIGHT, transparent: true, opacity: 0.8 })
    )
  )

  boardGroup.position.set(0, 12, 0)
  boardGroup.visible = false
  scene.add(boardGroup)
}

const createWinnerBillboard = () => {
  const c = document.createElement('canvas')
  c.width = 1024
  c.height = 384
  const ctx = c.getContext('2d')

  ctx.clearRect(0, 0, 1024, 384)
  ctx.fillStyle = 'rgba(6, 14, 11, 0.94)'
  roundedRectPath(ctx, 0, 0, 1024, 384, 40)
  ctx.fill()
  ctx.strokeStyle = '#0ecb81'
  ctx.lineWidth = 6
  roundedRectPath(ctx, 8, 8, 1008, 368, 34)
  ctx.stroke()

  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.font = '800 128px "JetBrains Mono", monospace'
  ctx.fillStyle = '#eafff5'
  ctx.shadowColor = 'rgba(14, 203, 129, 0.95)'
  ctx.shadowBlur = 46
  ctx.fillText('VETHER WINS', 512, 150)

  ctx.font = '700 64px "JetBrains Mono", monospace'
  ctx.fillStyle = '#f0b90b'
  ctx.shadowColor = 'rgba(240, 185, 9, 0.8)'
  ctx.shadowBlur = 26
  ctx.fillText('P1 · FINISH', 512, 292)

  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 8

  const geo = new THREE.PlaneGeometry(30, 11.25)
  const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, side: THREE.DoubleSide })
  winnerBillboard = new THREE.Mesh(geo, mat)

  const pF = trackCurve.getPointAt(finishU)
  winnerBillboard.position.set(pF.x, 11.5, pF.z)
  winnerBillboard.visible = false
  raceRoot.add(winnerBillboard)
}

const resetBoardAnim = (standings) => {
  boardAnim = {}
  standings.forEach((c, i) => {
    boardAnim[c.name] = i
  })
}

const createRaceWorld = () => {
  raceRoot = new THREE.Group()
  scene.add(raceRoot)

  createTrack()
  createCars()
  createWinnerBillboard()

  raceRoot.visible = false
}


const sampleKeyframes = (kf, progress) => {
  let a = kf[0]
  let b = kf[kf.length - 1]

  for (let i = 0; i < kf.length - 1; i++) {
    if (progress >= kf[i].p && progress <= kf[i + 1].p) {
      a = kf[i]
      b = kf[i + 1]
      break
    }
  }

  const span = Math.max(1e-4, b.p - a.p)
  const t = smoothstep(clamp01((progress - a.p) / span))

  tmpVec.set(
    THREE.MathUtils.lerp(a.pos[0], b.pos[0], t),
    THREE.MathUtils.lerp(a.pos[1], b.pos[1], t),
    THREE.MathUtils.lerp(a.pos[2], b.pos[2], t)
  )
  tmpLook.set(
    THREE.MathUtils.lerp(a.look[0], b.look[0], t),
    THREE.MathUtils.lerp(a.look[1], b.look[1], t),
    THREE.MathUtils.lerp(a.look[2], b.look[2], t)
  )
  const roll = THREE.MathUtils.lerp(a.roll, b.roll, t)

  return { roll }
}

const updateChart = (g, st, dur) => {
  const ud = g.userData
  const bs = ud.baseScale || 1
  const baseY = ud.basePos ? ud.basePos.y : 0
  const baseRotY = ud.baseRotY || 0

  const enterU = easeOutCubic(clamp01(st / 0.24))
  const remain = dur - st
  const exitU = remain < 0.2 ? 1 - remain / 0.2 : 0

  g.scale.setScalar((0.94 + 0.06 * enterU - exitU * 0.1) * bs)
  g.rotation.y = baseRotY + exitU * 0.24 * dir
  g.rotation.x = Math.sin(st * 0.7) * 0.012
  g.position.y = baseY + Math.sin(st * 0.9) * 0.22

  ud.candles.forEach((c) => {
    const e = clamp01((st - c.delay) / 0.26)
    if (e <= 0) {
      c.mesh.scale.set(0, 0, 0)
      return
    }
    const sc = easeOutCubic(e)
    const sy = easeOutBack(e)
    c.mesh.scale.set(c.sx * sc, c.sy * Math.max(sy, 0.0001), c.sz * sc)
  })

  const growStart = 0.16
  const growEnd = ud.lastDelay + 0.32
  const p = clamp01((st - growStart) / Math.max(0.1, growEnd - growStart))
  ud.tubeGeo.setDrawRange(0, Math.floor((p * ud.totalIndices) / 3) * 3)

  ud.dot.visible = p > 0.995
  if (ud.dot.visible) {
    ud.dot.scale.setScalar(1 + Math.sin(st * 9) * 0.22)
    ud.dotMat.emissiveIntensity = 3.6 + Math.sin(st * 9) * 1.6
  }

  ud.tubeMat.emissiveIntensity = 2.2 + Math.sin(st * 2.6) * 0.7

  const pulse = st < growEnd ? 1.5 + Math.sin(st * 18) * 0.55 : 1.5
  ud.greenMat.emissiveIntensity = pulse
  ud.redMat.emissiveIntensity = pulse

  const sp = clamp01((st - 0.08) / Math.max(0.1, growEnd - 0.08))
  if (sp > 0.001 && sp < 1) {
    const x = -26 + sp * 52
    ud.scanBar.position.x = x
    ud.scanGlow.position.x = x
    ud.scanBar.visible = true
    ud.scanGlow.visible = true
    ud.scanMat.opacity = 0.7 + Math.sin(st * 22) * 0.2
  } else {
    ud.scanBar.visible = false
    ud.scanGlow.visible = false
  }

  if (ud.moonCurve) {
    const mp = clamp01((st - 1.9) / 2.4)
    ud.moonTubeGeo.setDrawRange(0, Math.floor((mp * ud.moonTotal) / 3) * 3)
    ud.moonTip.visible = mp > 0.01
    if (ud.moonTip.visible) {
      const pt = ud.moonCurve.getPointAt(Math.min(0.999, mp))
      ud.moonTip.position.copy(pt)
      ud.moonTip.scale.setScalar(1 + Math.sin(st * 16) * 0.25)
    }
    ud.moonTubeMat.emissiveIntensity = 3 + Math.sin(st * 10) * 0.9
    ud.clouds.forEach((sp) => {
      sp.position.x = sp.userData.baseX + Math.sin(st * sp.userData.speed + sp.userData.phase) * 1.6
    })
  }

  return exitU
}

const switchTo = (idx) => {
  deckIdx = idx
  sceneTime = 0
  const item = DECK[deckIdx]

  camSmoothInit = false
  winnerT = -1
  prevFinishU = null
  if (winnerBillboard) winnerBillboard.visible = false

  if (idx === 0) resetRace()

  chartGroups.forEach((g) => (g.visible = false))
  satGroups.forEach((g) => (g.visible = false))
  raceRoot.visible = false
  boardGroup.visible = false

  if (item.type === 'chart') {
    const rank = getPlayerRank()
    const g = chartGroups[item.moon ? 5 : pickChartForRank(rank)]
    resetScene(g)
    g.visible = true
    activeChart = g

    satGroups.forEach((sg) => {
      resetScene(sg)
      sg.visible = true
    })

    const cfg = g.userData.cfg
    paintLabel(g.userData.labelCanvas, cfg.title, `P${rank} · ${cfg.sub}`)
    g.userData.labelTexture.needsUpdate = true

    currentAccent = g.userData.accent
    currentNeon = g.userData.neon
  } else {
    activeChart = null
    raceRoot.visible = true
    currentAccent = GREEN
    currentNeon = GREEN_LIGHT
    playerBoost = 0

    const player = cars.find((c) => c.isPlayer)
    if (player) raceStartU = ((player.dist % 1) + 1) % 1

    if (item.type === 'race' && item.variant === 'finish') {
      setupFinishPack()
      prevFinishU = ((player.dist % 1) + 1) % 1
    }

    if (item.type === 'leaderboard') {
      boardGroup.visible = true
      boardPulse = 1
      resetBoardAnim(computeStandings())
      drawBoard(computeStandings(), false, boardAnim)
    } else if (item.type === 'podium') {
      const maxOther = Math.max(...cars.filter((c) => !c.isPlayer).map((c) => c.dist))
      if (player && player.dist <= maxOther) {
        player.dist = maxOther + 0.03
      }
      drawPositionBadge(1)
      prevPlayerRank = 1
      lastStandingsKey = ''
      boardGroup.visible = true
      boardPulse = 1
      resetBoardAnim(computeStandings())
      drawBoard(computeStandings(), true, boardAnim)
    }
  }

  keyLight.color.setHex(currentAccent)
  accentLight.color.setHex(currentAccent)
  flashLight.color.setHex(currentAccent)
  if (gridFloor?.material) gridFloor.material.color.setHex(currentAccent)

  flash = 1
  burst = 1
  dir = deckIdx % 2 === 0 ? 1 : -1
}

const updateDeck = (dt) => {
  sceneTime += dt

  let item = DECK[deckIdx]
  if (sceneTime >= item.dur) {
    switchTo((deckIdx + 1) % DECK.length)
    item = DECK[deckIdx]
  }

  if (item.type === 'chart') {
    updateChart(activeChart, sceneTime, item.dur)
    satGroups.forEach((sg) => updateChart(sg, sceneTime, item.dur))
  } else if (item.type === 'leaderboard' || item.type === 'podium') {
    boardPulse = Math.max(0, boardPulse - dt * 3)
    boardGroup.scale.setScalar(1 + boardPulse * 0.05)

    const standings = computeStandings()
    standings.forEach((c, i) => {
      if (boardAnim[c.name] === undefined) boardAnim[c.name] = i
      boardAnim[c.name] += (i - boardAnim[c.name]) * Math.min(1, dt * 8)
    })
    drawBoard(standings, item.type === 'podium', boardAnim)
  }
}

const raceCamera = (variant, st, dur) => {
  const player = cars.find((c) => c.isPlayer)
  const carPos = player.group.position
  const k = clamp01(st / dur)
  const shakeX = Math.sin(elapsed * 3.1) * 0.04
  const shakeY = Math.sin(elapsed * 2.3) * 0.03

  if (variant === 'wide') {
    const ang = 0.6 + k * 0.4
    camera.position.set(Math.sin(ang) * 430 + shakeX, 225 + shakeY, Math.cos(ang) * 430)
    tmpLook.set(0, -10, 0)
    return 0
  }

  if (variant === 'finish') {
    const pF = trackCurve.getPointAt(finishU)
    const tF = trackCurve.getTangentAt(finishU)
    tmpA.set(tF.x, 0, tF.z).normalize()
    tmpB.set(-tmpA.z, 0, tmpA.x)
    const sideSign = tmpB.x * pF.x + tmpB.z * pF.z > 0 ? -1 : 1

    const lineX = pF.x + tmpA.x * 14 + tmpB.x * 7.5 * sideSign
    const lineY = 2.9
    const lineZ = pF.z + tmpA.z * 14 + tmpB.z * 7.5 * sideSign
    const lineLookX = pF.x - tmpA.x * 7
    const lineLookZ = pF.z - tmpA.z * 7

    const u = ((player.dist % 1) + 1) % 1
    const t = trackCurve.getTangentAt(u)
    tmpA.set(t.x, 0, t.z).normalize()
    tmpB.set(-tmpA.z, 0, tmpA.x)

    const followX = carPos.x - tmpA.x * 10 + tmpB.x * 4.2
    const followY = carPos.y + 3.2
    const followZ = carPos.z - tmpA.z * 10 + tmpB.z * 4.2

    const blend = smoothstep(clamp01((st / dur - 0.42) / 0.26))

    camera.position.set(
      THREE.MathUtils.lerp(followX, lineX, blend) + shakeX,
      THREE.MathUtils.lerp(followY, lineY, blend) + shakeY,
      THREE.MathUtils.lerp(followZ, lineZ, blend)
    )

    tmpLook.set(
      THREE.MathUtils.lerp(carPos.x, lineLookX, blend),
      THREE.MathUtils.lerp(carPos.y + 0.8, 1.0, blend),
      THREE.MathUtils.lerp(carPos.z, lineLookZ, blend)
    )
    return 0.018 * Math.sin(elapsed * 1.1)
  }

  const u = ((player.dist % 1) + 1) % 1
  const t = trackCurve.getTangentAt(u)
  tmpA.set(t.x, 0, t.z).normalize()

  if (variant === 'chaseLow') {
    camera.position.set(
      carPos.x - tmpA.x * 7.0,
      carPos.y + 1.8 + shakeY,
      carPos.z - tmpA.z * 7.0
    )
    tmpLook.copy(carPos).addScaledVector(tmpA, 2.2)
    tmpLook.y += 0.7
    return Math.sin(elapsed * 1.1) * 0.03
  }

  if (variant === 'side') {
    tmpB.set(-tmpA.z, 0, tmpA.x)
    camera.position.set(
      carPos.x + tmpA.x * 8.5 + tmpB.x * 4.2,
      carPos.y + 2.4 + shakeY,
      carPos.z + tmpA.z * 8.5 + tmpB.z * 4.2
    )
    tmpLook.copy(carPos).addScaledVector(tmpA, -1.2)
    tmpLook.y += 0.7
    return 0.025 * Math.sin(elapsed * 1.2)
  }

  camera.position.set(
    carPos.x - tmpA.x * 10.5 + shakeX,
    carPos.y + 3.4 + shakeY,
    carPos.z - tmpA.z * 10.5
  )
  tmpLook.copy(carPos).addScaledVector(tmpA, 2.6)
  tmpLook.y += 0.8
  return -0.02 * Math.sin(elapsed * 1.3)
}

const leaderboardCamera = (st, dur) => {
  const k = smoothstep(clamp01(st / (dur - 0.3)))
  const playerRank = computeStandings().findIndex((c) => c.isPlayer) + 1
  const push = playerRank === 1 ? easeOutCubic(clamp01(st / 1.2)) : 0
  camera.position.set(
    Math.sin(elapsed * 1.1) * 0.3,
    12.4 + k * 1.0 - push * 0.5,
    52 - k * 15 - push * 7
  )
  tmpLook.set(0, 12, 0)
  return 0.02 * Math.sin(elapsed * 0.8)
}

const onMouseMove = (e) => {
  mouse.x = (e.clientX / window.innerWidth) * 2 - 1
  mouse.y = -(e.clientY / window.innerHeight) * 2 + 1
}

const onResize = () => {
  if (!camera || !renderer) return
  const w = window.innerWidth
  const h = window.innerHeight
  camera.aspect = w / h
  camera.updateProjectionMatrix()
  renderer.setSize(w, h)
  if (composer) composer.setSize(w, h)
  if (reducedMotion) redrawFrame?.(0)
}

const init = () => {
  if (!container.value) return

  lowPower = window.matchMedia('(pointer: coarse)').matches || window.innerWidth < 768
  reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches

  scene = new THREE.Scene()
  scene.fog = new THREE.FogExp2(BG, 0.0011)

  camera = new THREE.PerspectiveCamera(58, window.innerWidth / window.innerHeight, 0.1, 3000)
  camera.position.set(0, 0, 36)

  const dpr = Math.min(window.devicePixelRatio, lowPower ? 1.25 : 2)

  renderer = new THREE.WebGLRenderer({
    antialias: !lowPower,
    alpha: false,
    powerPreference: lowPower ? 'default' : 'high-performance',
  })
  renderer.setPixelRatio(dpr)
  renderer.setSize(window.innerWidth, window.innerHeight)
  renderer.setClearColor(BG, 1)
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.12
  renderer.outputColorSpace = THREE.SRGBColorSpace
  container.value.appendChild(renderer.domElement)

  onContextLost = (event) => {
    event.preventDefault()
    if (rafId) cancelAnimationFrame(rafId)
  }
  renderer.domElement.addEventListener('webglcontextlost', onContextLost, false)

  clock = new THREE.Clock()

  scene.add(new THREE.AmbientLight(0x223344, 0.8))

  const dirLight = new THREE.DirectionalLight(0xffffff, 0.5)
  dirLight.position.set(0, 60, 25)
  scene.add(dirLight)

  keyLight = new THREE.PointLight(GREEN, 90, 160, 1.6)
  keyLight.position.set(-26, 12, 14)
  scene.add(keyLight)

  accentLight = new THREE.PointLight(RED, 70, 160, 1.6)
  accentLight.position.set(26, -8, 12)
  scene.add(accentLight)

  flashLight = new THREE.PointLight(GREEN, 0, 200, 1.4)
  flashLight.position.set(0, 2, 14)
  scene.add(flashLight)

  gridFloor = new THREE.GridHelper(420, 84, GREEN, 0x123029)
  gridFloor.position.y = -21
  gridFloor.material.transparent = true
  gridFloor.material.opacity = 0.18
  scene.add(gridFloor)

  CHART_CFG.forEach((cfg) => {
    const g = buildScenePanel(cfg)
    g.visible = false
    scene.add(g)
    chartGroups.push(g)
  })

  createSatellites()

  createParticles()
  createRaceWorld()
  createBoard()

  // Bloom + MSAA render target are too heavy for phones — use direct rendering there
  if (!lowPower) {
    const w = window.innerWidth
    const h = window.innerHeight
    const rt = new THREE.WebGLRenderTarget(Math.floor(w * dpr), Math.floor(h * dpr), {
      type: THREE.HalfFloatType,
      samples: 4,
    })
    composer = new EffectComposer(renderer, rt)
    composer.addPass(new RenderPass(scene, camera))
    bloomPass = new UnrealBloomPass(new THREE.Vector2(w, h), 0.85, 0.62, 0.15)
    composer.addPass(bloomPass)
  }

  window.addEventListener('resize', onResize)
  window.addEventListener('mousemove', onMouseMove)

  switchTo(0)
  startLoop()
}

const renderFrame = (dt) => {
  elapsed += dt

  updateDeck(dt)
  updateRaceWorld(dt)

  flash = Math.max(0, flash - dt * 2.8)
  burst = Math.max(0, burst - dt * 1.8)

  const item = DECK[deckIdx]
  let roll = 0

  if (item.type === 'chart') {
    const g = activeChart
    const remain = item.dur - sceneTime
    const exitU = remain < 0.2 ? 1 - remain / 0.2 : 0

    const progress = clamp01(sceneTime / (item.dur - 0.25))
    const res = sampleKeyframes(g.userData.cfg.kf, progress)
    roll = res.roll

    camera.position.copy(tmpVec)
    camera.position.x += parallax.x + Math.sin(elapsed * 1.6) * 0.18
    camera.position.y += parallax.y + Math.sin(elapsed * 2.1) * 0.22
    camera.position.lerp(CENTER15, exitU * 0.36)
    camera.position.lerp(CENTER16, (1 - easeOutCubic(clamp01(sceneTime / 0.24))) * 0.7)

    roll += Math.sin(elapsed * 1.3) * 0.012 + exitU * 0.1 * dir
  } else if (item.type === 'race') {
    roll = raceCamera(item.variant, sceneTime, item.dur)
    roll += Math.sin(elapsed * 1.3) * 0.01

    if (!camSmoothInit) {
      camSmoothPos.copy(camera.position)
      camSmoothLook.copy(tmpLook)
      camSmoothInit = true
    } else {
      camSmoothPos.lerp(camera.position, 1 - Math.exp(-dt * 6))
      camSmoothLook.lerp(tmpLook, 1 - Math.exp(-dt * 8))
    }
    camera.position.copy(camSmoothPos)
    tmpLook.copy(camSmoothLook)
  } else {
    roll = leaderboardCamera(sceneTime, item.dur)
  }

  camera.up.set(Math.sin(roll), Math.cos(roll), 0)
  camera.lookAt(tmpLook)

  if (winnerBillboard && winnerBillboard.visible) {
    const s = Math.max(0.001, easeOutBack(clamp01(winnerT / 0.5)))
    winnerBillboard.scale.setScalar(s)
    winnerBillboard.lookAt(camera.position)
  }

  if (particles) {
    particles.visible = !raceRoot.visible
    const pos = particleGeo.attributes.position.array
    const mult = 1 + burst * 4
    for (let i = 0; i < particleSpeeds.length; i++) {
      const i3 = i * 3
      pos[i3 + 1] += particleSpeeds[i] * dt * 1.8 * mult
      if (pos[i3 + 1] > 40) pos[i3 + 1] = -40
    }
    particleGeo.attributes.position.needsUpdate = true
    particles.rotation.y = elapsed * 0.012
  }

  keyLight.position.x = -26 + Math.sin(elapsed * 0.5) * 8
  keyLight.position.z = 14 + Math.cos(elapsed * 0.4) * 6
  accentLight.position.x = 26 + Math.cos(elapsed * 0.45) * 8
  accentLight.position.z = 12 + Math.sin(elapsed * 0.5) * 6

  flashLight.intensity = flash * 90
  if (bloomPass) bloomPass.strength = 0.82 + flash * 0.55

  if (composer) composer.render()
  else renderer.render(scene, camera)
}

redrawFrame = renderFrame

const startLoop = () => {
  // Respect reduced-motion preference: draw a single static frame
  if (reducedMotion) {
    renderFrame(0.016)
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
    renderFrame(Math.min(clock.getDelta(), 0.05))
  }
  rafId = requestAnimationFrame(animate)
}

const cleanup = () => {
  if (rafId) cancelAnimationFrame(rafId)
  redrawFrame = null
  window.removeEventListener('resize', onResize)
  window.removeEventListener('mousemove', onMouseMove)
  if (renderer?.domElement && onContextLost) {
    renderer.domElement.removeEventListener('webglcontextlost', onContextLost)
  }

  scene?.traverse((obj) => {
    if (obj.geometry) obj.geometry.dispose()
    if (obj.material) {
      if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose())
      else obj.material.dispose()
    }
  })
  composer?.dispose?.()
  renderer?.dispose()
  // Release the WebGL context right away; dispose() alone can leave it alive and
  // repeated route switches can exhaust the browser's context limit
  renderer?.forceContextLoss?.()
  renderer?.domElement?.remove()
  renderer = null
  composer = null
  bloomPass = null
  scene = null
  camera = null
  clock = null
  particles = null
  particleGeo = null
  particleSpeeds = null
}

onMounted(() => {
  try {
    init()
  } catch (error) {
    console.warn('3D scene disabled:', error)
    cleanup()
  }
})
onUnmounted(() => cleanup())
</script>
