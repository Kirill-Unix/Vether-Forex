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
    bias: 1.35,
    seed: 7,
    accent: GREEN,
    neon: GREEN_LIGHT,
    kf: [
      { p: 0.0, pos: [0, -2, 36], look: [0, -2, 0], roll: 0 },
      { p: 0.18, pos: [-13, -5, 25], look: [-3, -1, 0], roll: 0.06 },
      { p: 0.38, pos: [11, 6, 22], look: [4, 4, 0], roll: -0.06 },
      { p: 0.58, pos: [0, 16, 30], look: [0, 2, 0], roll: 0 },
      { p: 0.78, pos: [15, -4, 20], look: [5, -1, 0], roll: -0.05 },
      { p: 1.0, pos: [0, 2, 42], look: [0, 2, 0], roll: 0 },
    ],
  },
  {
    id: 'crash',
    title: 'NAS100 · M5',
    sub: '-3.12%',
    bias: -1.45,
    seed: 13,
    accent: RED,
    neon: RED,
    kf: [
      { p: 0.0, pos: [0, 7, 36], look: [0, 2, 0], roll: 0 },
      { p: 0.18, pos: [14, 4, 22], look: [4, -2, 0], roll: -0.07 },
      { p: 0.38, pos: [-12, -6, 24], look: [-4, -5, 0], roll: 0.06 },
      { p: 0.58, pos: [0, -12, 28], look: [0, -3, 0], roll: 0 },
      { p: 0.78, pos: [15, 5, 20], look: [5, 1, 0], roll: -0.05 },
      { p: 1.0, pos: [0, -2, 42], look: [0, -3, 0], roll: 0 },
    ],
  },
  {
    id: 'gold',
    title: 'XAU/USD · H1',
    sub: '+1.86%',
    bias: 1.05,
    seed: 21,
    accent: GREEN,
    neon: GREEN_LIGHT,
    kf: [
      { p: 0.0, pos: [-10, -6, 28], look: [-2, -2, 0], roll: 0.04 },
      { p: 0.2, pos: [0, 0, 18], look: [0, 0, 0], roll: 0 },
      { p: 0.4, pos: [13, 3, 22], look: [4, 2, 0], roll: -0.05 },
      { p: 0.6, pos: [0, 15, 26], look: [0, 1, 0], roll: 0 },
      { p: 0.8, pos: [-14, 2, 19], look: [-3, 1, 0], roll: 0.05 },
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
      { p: 0.2, pos: [-7, 7, 25], look: [0, 0, 0], roll: 0.09 },
      { p: 0.4, pos: [9, -6, 20], look: [0, 0, 0], roll: -0.09 },
      { p: 0.6, pos: [14, 4, 24], look: [3, 1, 0], roll: -0.04 },
      { p: 0.8, pos: [-10, 2, 26], look: [-2, 0, 0], roll: 0.04 },
      { p: 1.0, pos: [0, 0, 44], look: [0, 0, 0], roll: 0 },
    ],
  },
  {
    id: 'btc',
    title: 'BTC/USDT · H4',
    sub: '+5.42%',
    bias: 1.5,
    seed: 55,
    accent: GREEN,
    neon: GREEN_LIGHT,
    kf: [
      { p: 0.0, pos: [0, -9, 31], look: [0, 0, 0], roll: 0 },
      { p: 0.2, pos: [17, 2, 22], look: [4, 2, 0], roll: -0.06 },
      { p: 0.4, pos: [-13, 8, 26], look: [-2, 4, 0], roll: 0.06 },
      { p: 0.6, pos: [0, 18, 30], look: [0, 3, 0], roll: 0 },
      { p: 0.8, pos: [12, -6, 20], look: [4, -2, 0], roll: -0.05 },
      { p: 1.0, pos: [0, 4, 46], look: [0, 2, 0], roll: 0 },
    ],
  },
]

const DECK = [
  { type: 'chart', ci: 0, dur: 3.9 },
  { type: 'race', variant: 'trackside', dur: 2.9 },
  { type: 'chart', ci: 1, dur: 3.9 },
  { type: 'race', variant: 'low', dur: 2.7 },
  { type: 'chart', ci: 2, dur: 3.9 },
  { type: 'leaderboard', dur: 5.8 },
  { type: 'chart', ci: 3, dur: 3.9 },
  { type: 'race', variant: 'chase', dur: 2.9 },
  { type: 'chart', ci: 4, dur: 3.9 },
  { type: 'race', variant: 'wide', dur: 2.8 },
]

const LB_STEPS = [1.15, 2.05, 2.95, 3.85]
const LB_NAMES = ['APEX', 'NITRO', 'QUANT', 'TURBO']

const FORWARD = new THREE.Vector3(0, 0, 1)
const CENTER15 = new THREE.Vector3(0, 0, 15)
const CENTER16 = new THREE.Vector3(0, 0, 16)

let scene, camera, renderer, composer, bloomPass, clock
let rafId
let chartGroups = []
let particles, particleGeo, particleSpeeds
let gridFloor
let keyLight, accentLight, flashLight

let raceRoot, trackCurve, carGroup, carWheels = [], carLight
let trailLine, trailGeo, trailPos, trailCol
const TRAIL_COUNT = 46
const trailColorObj = new THREE.Color(GREEN)

let boardGroup, boardCanvas, boardCtx, boardTexture

let deckIdx = 0
let sceneTime = 0
let elapsed = 0
let flash = 0
let burst = 0
let dir = 1
let currentAccent = GREEN
let currentNeon = GREEN_LIGHT

let carU = 0.04
let sceneStartU = 0
let boardRank = 5
let nextLb = 0
let boardPulse = 0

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

const makeLabelTexture = (title, sub) => {
  const c = document.createElement('canvas')
  c.width = 2048
  c.height = 400
  const ctx = c.getContext('2d')

  ctx.clearRect(0, 0, c.width, c.height)
  ctx.font = '700 148px "JetBrains Mono", monospace'
  ctx.fillStyle = '#d9f7ec'
  ctx.shadowColor = 'rgba(14, 203, 129, 0.9)'
  ctx.shadowBlur = 40
  ctx.fillText(title, 40, 172)

  ctx.font = '600 88px "JetBrains Mono", monospace'
  ctx.fillStyle = sub.startsWith('-') ? '#f6465d' : '#0ecb81'
  ctx.shadowColor = sub.startsWith('-') ? 'rgba(246,70,93,0.8)' : 'rgba(14,203,129,0.8)'
  ctx.fillText(sub, 40, 316)

  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 8
  return tex
}

const createCandleData = (count, bias, seed) => {
  const rand = mulberry32(seed)
  const candles = []
  let prevClose = 0

  for (let i = 0; i < count; i++) {
    const drift = bias * 0.35
    const delta = (rand() - 0.5) * 2.6 + drift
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
  const candlesData = createCandleData(count, cfg.bias, cfg.seed)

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

  const labelTex = makeLabelTexture(cfg.title, cfg.sub)
  const label = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: labelTex, transparent: true, depthWrite: false })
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
  g.scale.setScalar(0.94)
  g.rotation.set(0, 0, 0)
  g.position.set(0, 0, 0)
}

const createParticles = () => {
  const count = 1800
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

const createTrackAndCar = () => {
  raceRoot = new THREE.Group()
  scene.add(raceRoot)

  const pts = [
    [54, -5, 14],
    [36, 2, 26],
    [10, 5, 22],
    [-16, 1, 26],
    [-44, -2, 20],
    [-54, -6, -4],
    [-36, -3, -30],
    [0, 1, -36],
    [36, -3, -30],
    [54, -6, -4],
  ].map(([x, y, z]) => new THREE.Vector3(x, y, z))

  trackCurve = new THREE.CatmullRomCurve3(pts, true, 'catmullrom', 0.5)

  const N = 260
  const pos = new Float32Array((N + 1) * 2 * 3)
  const idx = []
  const left = []
  const right = []

  for (let i = 0; i <= N; i++) {
    const u = i / N
    const p = trackCurve.getPointAt(u)
    const t = trackCurve.getTangentAt(u)
    tmpA.crossVectors(t, tmpUp).normalize().multiplyScalar(3.4)
    const L = p.clone().add(tmpA)
    const R = p.clone().sub(tmpA)
    pos.set([L.x, L.y, L.z, R.x, R.y, R.z], i * 6)
    left.push(L.clone())
    right.push(R.clone())

    if (i < N) {
      const a = i * 2
      const b = a + 1
      const c = a + 2
      const d = a + 3
      idx.push(a, c, b, b, c, d)
    }
  }

  const ribbonGeo = new THREE.BufferGeometry()
  ribbonGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3))
  ribbonGeo.setIndex(idx)
  const ribbon = new THREE.Mesh(
    ribbonGeo,
    new THREE.MeshBasicMaterial({ color: 0x0a141d, transparent: true, opacity: 0.94, side: THREE.DoubleSide })
  )
  raceRoot.add(ribbon)

  raceRoot.add(
    new THREE.Line(
      new THREE.BufferGeometry().setFromPoints(left),
      new THREE.LineBasicMaterial({ color: GREEN, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending })
    )
  )
  raceRoot.add(
    new THREE.Line(
      new THREE.BufferGeometry().setFromPoints(right),
      new THREE.LineBasicMaterial({ color: RED, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending })
    )
  )

  raceRoot.add(
    new THREE.Mesh(
      new THREE.TubeGeometry(trackCurve, 320, 0.06, 5, true),
      new THREE.MeshBasicMaterial({ color: 0x18434f })
    )
  )

  // --- Car ---
  carGroup = new THREE.Group()

  const bodyMat = new THREE.MeshStandardMaterial({
    color: 0x18202c,
    metalness: 0.85,
    roughness: 0.3,
    emissive: 0x0a2a1c,
    emissiveIntensity: 0.6,
  })
  const neonMat = new THREE.MeshStandardMaterial({
    color: GREEN,
    emissive: GREEN,
    emissiveIntensity: 2.6,
    roughness: 0.25,
  })
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x0c0f14, roughness: 0.9, metalness: 0.1 })
  const lampMat = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xdfffe9, emissiveIntensity: 3 })
  const tailMat = new THREE.MeshStandardMaterial({ color: RED, emissive: RED, emissiveIntensity: 3.5 })

  const plank = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.16, 4.6), bodyMat)
  plank.position.y = 0.18
  carGroup.add(plank)

  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.55, 1.5, 10), bodyMat)
  nose.rotation.x = Math.PI / 2
  nose.position.set(0, 0.28, 2.75)
  carGroup.add(nose)

  const cockpit = new THREE.Mesh(new THREE.SphereGeometry(0.5, 16, 12), bodyMat)
  cockpit.scale.set(0.8, 0.65, 1.6)
  cockpit.position.set(0, 0.42, -0.25)
  carGroup.add(cockpit)

  const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 10), neonMat)
  helmet.position.set(0, 0.62, -0.2)
  carGroup.add(helmet)

  ;[-1, 1].forEach((sx) => {
    const pod = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.3, 2.2), bodyMat)
    pod.position.set(sx * 0.85, 0.24, -0.35)
    carGroup.add(pod)

    const strip = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.06, 1.7), neonMat)
    strip.position.set(sx * 1.1, 0.36, -0.35)
    carGroup.add(strip)
  })

  const frontWing = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.08, 0.55), neonMat)
  frontWing.position.set(0, 0.12, 2.55)
  carGroup.add(frontWing)

  const rearWing = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.1, 0.5), neonMat)
  rearWing.position.set(0, 0.95, -2.15)
  carGroup.add(rearWing)
  ;[-0.95, 0.95].forEach((sx) => {
    const support = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.75, 0.3), bodyMat)
    support.position.set(sx, 0.58, -2.15)
    carGroup.add(support)
  })

  const tailLight = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.1, 0.08), tailMat)
  tailLight.position.set(0, 0.42, -2.42)
  carGroup.add(tailLight)

  ;[-1, 1].forEach((sx) => {
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 8), lampMat)
    lamp.position.set(sx * 0.45, 0.3, 2.3)
    carGroup.add(lamp)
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
    carGroup.add(pivot)
    carWheels.push(pivot)
  })

  carLight = new THREE.PointLight(GREEN, 16, 18, 1.8)
  carLight.position.set(0, 0.3, 0)
  carGroup.add(carLight)

  carGroup.scale.setScalar(1.15)
  raceRoot.add(carGroup)

  // --- Trail ---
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

  raceRoot.visible = false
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

const drawBoard = (rank) => {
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

  ctx.fillStyle = '#8b9bb0'
  ctx.font = '600 30px "JetBrains Mono", monospace'
  ctx.fillText('RACE STANDINGS', 44, 66)

  ctx.textAlign = 'right'
  ctx.fillStyle = '#0ecb81'
  ctx.fillText('LAP 18 / 24', W - 44, 66)
  ctx.textAlign = 'left'

  let oi = 0
  const rowH = 92
  const top = 108

  for (let r = 1; r <= 5; r++) {
    const isMe = r === rank
    const name = isMe ? 'VETHER' : LB_NAMES[oi++]
    const y = top + (r - 1) * (rowH + 12)

    if (isMe) {
      const grd = ctx.createLinearGradient(40, 0, W - 40, 0)
      grd.addColorStop(0, 'rgba(14, 203, 129, 0.30)')
      grd.addColorStop(1, 'rgba(14, 203, 129, 0.05)')
      ctx.fillStyle = grd
      ctx.strokeStyle = '#0ecb81'
    } else if (r === 1) {
      ctx.fillStyle = 'rgba(240, 185, 9, 0.10)'
      ctx.strokeStyle = 'rgba(240, 185, 9, 0.45)'
    } else {
      ctx.fillStyle = 'rgba(255,255,255,0.035)'
      ctx.strokeStyle = 'rgba(28, 42, 58, 0.9)'
    }

    ctx.lineWidth = isMe ? 3 : 1.5
    roundedRectPath(ctx, 40, y, W - 80, rowH, 18)
    ctx.fill()
    ctx.stroke()

    ctx.font = '700 44px "JetBrains Mono", monospace'
    ctx.fillStyle = isMe ? '#35e0a1' : r === 1 ? '#f0b90b' : '#8b9bb0'
    ctx.fillText('P' + r, 66, y + 62)

    ctx.fillStyle = isMe ? '#eafff5' : '#c8d4e2'
    ctx.fillText(name, 190, y + 62)

    ctx.textAlign = 'right'
    if (isMe && r === 1) {
      ctx.fillStyle = '#0ecb81'
      ctx.font = '700 38px "JetBrains Mono", monospace'
      ctx.fillText('★ LEADER', W - 66, y + 60)
    } else {
      ctx.font = '600 32px "JetBrains Mono", monospace'
      ctx.fillStyle = isMe ? '#35e0a1' : '#8b9bb0'
      ctx.fillText('+' + ((r - 1) * 0.284).toFixed(3), W - 66, y + 58)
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

  const geo = new THREE.PlaneGeometry(26, 16.25)
  const mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: boardTexture, transparent: true }))
  boardGroup.add(mesh)

  boardGroup.add(
    new THREE.LineSegments(
      new THREE.EdgesGeometry(geo),
      new THREE.LineBasicMaterial({ color: GREEN_LIGHT, transparent: true, opacity: 0.8 })
    )
  )

  boardGroup.position.set(0, 3.2, 0)
  boardGroup.visible = false
  scene.add(boardGroup)
}

const switchTo = (idx) => {
  deckIdx = idx
  sceneTime = 0
  const item = DECK[deckIdx]

  chartGroups.forEach((g) => (g.visible = false))
  raceRoot.visible = false
  boardGroup.visible = false

  if (item.type === 'chart') {
    const g = chartGroups[item.ci]
    resetScene(g)
    g.visible = true
    currentAccent = g.userData.accent
    currentNeon = g.userData.neon
  } else {
    raceRoot.visible = true
    sceneStartU = carU
    currentAccent = GREEN
    currentNeon = GREEN_LIGHT

    if (item.type === 'leaderboard') {
      boardGroup.visible = true
      boardRank = 5
      nextLb = 0
      boardPulse = 1
      drawBoard(5)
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
  const enterU = easeOutCubic(clamp01(st / 0.24))
  const remain = dur - st
  const exitU = remain < 0.2 ? 1 - remain / 0.2 : 0

  g.scale.setScalar(0.94 + 0.06 * enterU - exitU * 0.1)
  g.rotation.y = exitU * 0.24 * dir
  g.rotation.x = Math.sin(st * 0.7) * 0.012
  g.position.y = Math.sin(st * 0.9) * 0.22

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

  return exitU
}

const updateCar = (dt) => {
  if (!raceRoot.visible) return

  const boost = 1 + burst * 0.85
  carU = (carU + dt * 0.13 * boost) % 1

  const p = trackCurve.getPointAt(carU)
  const t = trackCurve.getTangentAt(carU)

  carGroup.position.set(p.x, p.y + 0.55, p.z)

  tmpA.set(t.x, 0, t.z).normalize()
  carGroup.quaternion.setFromUnitVectors(FORWARD, tmpA)

  const tNext = trackCurve.getTangentAt((carU + 0.008) % 1)
  tmpB.set(tNext.x, 0, tNext.z).normalize()
  const turn = tmpA.x * tmpB.z - tmpA.z * tmpB.x
  const bank = THREE.MathUtils.clamp(turn * 3.2, -0.2, 0.2)
  carGroup.rotateZ(-bank)

  carWheels.forEach((w) => {
    w.rotation.x += dt * 60 * boost
  })

  carLight.intensity = 14 + Math.sin(elapsed * 20) * 3

  trailColorObj.setHex(currentNeon)

  for (let i = 0; i < TRAIL_COUNT; i++) {
    const u = (carU - i * 0.0026 + 1) % 1
    const tp = trackCurve.getPointAt(u)
    trailPos[i * 3] = tp.x
    trailPos[i * 3 + 1] = tp.y + 0.6
    trailPos[i * 3 + 2] = tp.z

    const f = Math.pow(1 - i / TRAIL_COUNT, 2.2)
    trailCol[i * 3] = trailColorObj.r * f
    trailCol[i * 3 + 1] = trailColorObj.g * f
    trailCol[i * 3 + 2] = trailColorObj.b * f
  }

  trailGeo.attributes.position.needsUpdate = true
  trailGeo.attributes.color.needsUpdate = true
}

const raceCamera = (variant, st, dur) => {
  const carPos = carGroup.position
  const k = clamp01(st / dur)
  const shakeX = Math.sin(elapsed * 3.1) * 0.15
  const shakeY = Math.sin(elapsed * 2.3) * 0.12

  if (variant === 'trackside' || variant === 'low') {
    const lapOffset = variant === 'trackside' ? 0.15 : 0.09
    const um = (sceneStartU + lapOffset) % 1
    const pp = trackCurve.getPointAt(um)

    tmpA.copy(pp)
    tmpA.y = 0
    tmpA.normalize()

    const dist = variant === 'trackside' ? 12.5 : 6.2
    camera.position.set(
      pp.x + tmpA.x * (dist + k * 2.2) + shakeX,
      pp.y + (variant === 'trackside' ? 3.4 : 0.9) + shakeY,
      pp.z + tmpA.z * (dist + k * 2.2)
    )

    tmpLook.copy(carPos)
    return variant === 'trackside' ? 0.02 * Math.sin(elapsed * 0.9) : -0.05
  }

  if (variant === 'chase') {
    const t = trackCurve.getTangentAt(carU)
    tmpA.set(t.x, 0, t.z).normalize()
    camera.position.set(
      carPos.x - tmpA.x * 9.5 + shakeX,
      carPos.y + 3.4 + shakeY,
      carPos.z - tmpA.z * 9.5
    )
    tmpLook.copy(carPos).addScaledVector(tmpA, 3)
    return -0.045 * Math.sin(elapsed * 1.4)
  }

  const ang = 0.6 + k * 0.5
  camera.position.set(Math.sin(ang) * 55 + shakeX, 26 + shakeY, Math.cos(ang) * 55)
  tmpLook.set(0, -3, 0)
  return 0
}

const leaderboardCamera = (st, dur) => {
  const k = smoothstep(clamp01(st / (dur - 0.3)))
  const push = boardRank === 1 ? easeOutCubic(clamp01((st - LB_STEPS[3]) / 0.55)) : 0
  camera.position.set(
    Math.sin(elapsed * 1.1) * 0.25,
    3.4 + k * 1.1 - push * 0.4,
    34 - k * 12 - push * 4.5
  )
  tmpLook.set(0, 3.2, 0)
  return 0.02 * Math.sin(elapsed * 0.8)
}

const updateDeck = (dt) => {
  sceneTime += dt

  let item = DECK[deckIdx]
  if (sceneTime >= item.dur) {
    switchTo((deckIdx + 1) % DECK.length)
    item = DECK[deckIdx]
  }

  if (item.type === 'chart') {
    updateChart(chartGroups[item.ci], sceneTime, item.dur)
  } else if (item.type === 'leaderboard') {
    while (nextLb < LB_STEPS.length && sceneTime >= LB_STEPS[nextLb]) {
      nextLb++
      boardRank = 5 - nextLb
      drawBoard(boardRank)
      flash = Math.max(flash, 0.65)
      burst = Math.max(burst, 0.55)
      boardPulse = 1
    }
    boardPulse = Math.max(0, boardPulse - dt * 3)
    boardGroup.scale.setScalar(1 + boardPulse * 0.05)
  }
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
}

const init = () => {
  if (!container.value) return

  scene = new THREE.Scene()
  scene.fog = new THREE.FogExp2(BG, 0.0075)

  camera = new THREE.PerspectiveCamera(58, window.innerWidth / window.innerHeight, 0.1, 500)
  camera.position.set(0, 0, 36)

  const dpr = Math.min(window.devicePixelRatio, 2)

  renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'high-performance' })
  renderer.setPixelRatio(dpr)
  renderer.setSize(window.innerWidth, window.innerHeight)
  renderer.setClearColor(BG, 1)
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.12
  renderer.outputColorSpace = THREE.SRGBColorSpace
  container.value.appendChild(renderer.domElement)

  clock = new THREE.Clock()

  scene.add(new THREE.AmbientLight(0x223344, 0.75))

  const dirLight = new THREE.DirectionalLight(0xffffff, 0.5)
  dirLight.position.set(0, 40, 25)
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

  gridFloor = new THREE.GridHelper(360, 72, GREEN, 0x123029)
  gridFloor.position.y = -21
  gridFloor.material.transparent = true
  gridFloor.material.opacity = 0.22
  scene.add(gridFloor)

  CHART_CFG.forEach((cfg) => {
    const g = buildScenePanel(cfg)
    g.visible = false
    scene.add(g)
    chartGroups.push(g)
  })

  createParticles()
  createTrackAndCar()
  createBoard()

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

  window.addEventListener('resize', onResize)
  window.addEventListener('mousemove', onMouseMove)

  switchTo(0)
  animate()
}

const animate = () => {
  rafId = requestAnimationFrame(animate)

  const dt = Math.min(clock.getDelta(), 0.05)
  elapsed += dt

  updateDeck(dt)
  updateCar(dt)

  flash = Math.max(0, flash - dt * 2.8)
  burst = Math.max(0, burst - dt * 1.8)

  const item = DECK[deckIdx]
  let exitU = 0
  let roll = 0

  if (item.type === 'chart') {
    const g = chartGroups[item.ci]
    const remain = item.dur - sceneTime
    exitU = remain < 0.2 ? 1 - remain / 0.2 : 0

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
  } else {
    roll = leaderboardCamera(sceneTime, item.dur)
  }

  camera.up.set(Math.sin(roll), Math.cos(roll), 0)
  camera.lookAt(tmpLook)

  if (particles) {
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
}

const cleanup = () => {
  if (rafId) cancelAnimationFrame(rafId)
  window.removeEventListener('resize', onResize)
  window.removeEventListener('mousemove', onMouseMove)

  scene?.traverse((obj) => {
    if (obj.geometry) obj.geometry.dispose()
    if (obj.material) {
      if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose())
      else obj.material.dispose()
    }
  })
  composer?.dispose?.()
  renderer?.dispose()
}

onMounted(() => init())
onUnmounted(() => cleanup())
</script>
