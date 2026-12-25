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

let scene, camera, renderer, composer, clock
let rafId
let panels = []
let particles, particleGeo
let particleSpeeds
let gridFloor
let lights = {}
const mouse = { x: 0, y: 0 }
const parallax = { x: 0, y: 0 }

const SHOT_DURATION = 6.0

const SHOTS = [
  { pos: [0, 6, 44], look: [0, 3, -4] },
  { pos: [-17, 9, 12], look: [-30, 7, -12] },
  { pos: [17, 10, 10], look: [30, 8, -14] },
  { pos: [0, 16, 40], look: [0, 2, -6] },
  { pos: [-24, -5, -2], look: [-34, -9, -24] },
  { pos: [24, -4, 0], look: [34, -8, -26] },
  { pos: [0, 6, 44], look: [0, 3, -4] },
]

const PANEL_CONFIG = [
  { pos: [0, 3, -4], rotY: 0, title: 'EUR/USD · M15', bias: 0.25, seed: 11 },
  { pos: [-30, 7, -12], rotY: 0.55, title: 'XAU/USD · H1', bias: 0.35, seed: 22 },
  { pos: [30, 8, -14], rotY: -0.55, title: 'BTC/USDT · H4', bias: -0.18, seed: 33 },
  { pos: [-34, -9, -24], rotY: 0.7, title: 'GBP/USD · M5', bias: 0.2, seed: 44 },
  { pos: [34, -8, -26], rotY: -0.7, title: 'US500 · H1', bias: 0.3, seed: 55 },
]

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
  c.width = 1024
  c.height = 640
  const ctx = c.getContext('2d')

  ctx.fillStyle = 'rgba(7, 12, 18, 0.88)'
  ctx.fillRect(0, 0, c.width, c.height)

  ctx.strokeStyle = 'rgba(14, 203, 129, 0.06)'
  ctx.lineWidth = 1
  for (let x = 0; x <= c.width; x += 64) {
    ctx.beginPath()
    ctx.moveTo(x, 0)
    ctx.lineTo(x, c.height)
    ctx.stroke()
  }
  for (let y = 0; y <= c.height; y += 64) {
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
  return tex
}

const makeLabelTexture = (title, sub) => {
  const c = document.createElement('canvas')
  c.width = 1024
  c.height = 200
  const ctx = c.getContext('2d')

  ctx.clearRect(0, 0, c.width, c.height)
  ctx.font = '700 74px "JetBrains Mono", monospace'
  ctx.fillStyle = '#d9f7ec'
  ctx.shadowColor = 'rgba(14, 203, 129, 0.9)'
  ctx.shadowBlur = 24
  ctx.fillText(title, 20, 86)

  ctx.font = '600 44px "JetBrains Mono", monospace'
  ctx.fillStyle = sub.startsWith('-') ? '#f6465d' : '#0ecb81'
  ctx.shadowColor = sub.startsWith('-') ? 'rgba(246,70,93,0.8)' : 'rgba(14,203,129,0.8)'
  ctx.fillText(sub, 20, 158)

  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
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

const createChartPanel = (cfg) => {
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
    new THREE.LineBasicMaterial({ color: GREEN, transparent: true, opacity: 0.85 })
  )
  group.add(edges)

  const innerEdges = new THREE.LineSegments(
    new THREE.EdgesGeometry(new THREE.PlaneGeometry(W - 1.2, H - 1.2)),
    new THREE.LineBasicMaterial({ color: GREEN, transparent: true, opacity: 0.18 })
  )
  innerEdges.position.z = 0.01
  group.add(innerEdges)

  const count = 30
  const spacing = 1.62
  const candles = createCandleData(count, cfg.bias, cfg.seed)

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

  candles.forEach((c, i) => {
    const x = (i - (count - 1) / 2) * spacing
    const mat = c.bullish ? greenMat : redMat

    const wick = new THREE.Mesh(unitBox, mat)
    wick.scale.set(0.07, c.high - c.low, 0.07)
    wick.position.set(x, (c.high + c.low) / 2, 0.04)
    group.add(wick)

    const body = new THREE.Mesh(unitBox, mat)
    body.scale.set(0.78, c.body, 0.14)
    body.position.set(x, (c.open + c.close) / 2, 0.12)
    group.add(body)
  })

  const closePts = candles.map((c, i) => {
    const x = (i - (count - 1) / 2) * spacing
    return new THREE.Vector3(x, c.close, 0.35)
  })
  const curve = new THREE.CatmullRomCurve3(closePts)
  const tubeGeo = new THREE.TubeGeometry(curve, 220, 0.075, 6, false)
  const neonColor = cfg.bias >= 0 ? GREEN_LIGHT : RED
  const tubeMat = new THREE.MeshStandardMaterial({
    color: neonColor,
    emissive: neonColor,
    emissiveIntensity: 2.6,
    roughness: 0.2,
    metalness: 0.1,
  })
  const priceLine = new THREE.Mesh(tubeGeo, tubeMat)
  group.add(priceLine)

  const last = candles[candles.length - 1]
  const dotGeo = new THREE.SphereGeometry(0.28, 16, 16)
  const dotMat = new THREE.MeshStandardMaterial({
    color: neonColor,
    emissive: neonColor,
    emissiveIntensity: 4,
  })
  const lastDot = new THREE.Mesh(dotGeo, dotMat)
  const lastX = (count - 1 - (count - 1) / 2) * spacing
  lastDot.position.set(lastX, last.close, 0.38)
  group.add(lastDot)

  const pricePct = ((last.close - candles[0].close) / Math.abs(candles[0].close || 1) * 100).toFixed(2)
  const sub = `${pricePct >= 0 ? '+' : ''}${pricePct}%`

  const labelTex = makeLabelTexture(cfg.title, sub)
  const labelMat = new THREE.SpriteMaterial({
    map: labelTex,
    transparent: true,
    depthWrite: false,
  })
  const label = new THREE.Sprite(labelMat)
  label.scale.set(24, 4.7, 1)
  label.position.set(-14.5, H / 2 - 4.4, 0.6)
  group.add(label)

  group.position.set(...cfg.pos)
  group.rotation.y = cfg.rotY

  group.userData = {
    baseY: cfg.pos[1],
    baseRotY: cfg.rotY,
    phase: Math.random() * Math.PI * 2,
    tubeMat,
    dotMat,
    edges,
  }

  return group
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
    const radius = 12 + Math.random() * 75
    const theta = Math.random() * Math.PI * 2
    positions[i3] = Math.cos(theta) * radius
    positions[i3 + 1] = (Math.random() - 0.5) * 70
    positions[i3 + 2] = Math.sin(theta) * radius - 12

    const r = Math.random()
    const col = r < 0.62 ? cGreen : r < 0.82 ? cRed : cTeal
    colors[i3] = col.r
    colors[i3 + 1] = col.g
    colors[i3 + 2] = col.b

    particleSpeeds[i] = 0.25 + Math.random() * 1.6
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

const easeInOutCubic = (t) => {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2
}

const getShotState = (time) => {
  const total = SHOTS.length - 1
  const progress = (time / SHOT_DURATION) % total
  const idx = Math.floor(progress)
  const localT = progress - idx
  const eased = easeInOutCubic(localT)
  const a = SHOTS[idx]
  const b = SHOTS[idx + 1]

  const pos = new THREE.Vector3(
    THREE.MathUtils.lerp(a.pos[0], b.pos[0], eased),
    THREE.MathUtils.lerp(a.pos[1], b.pos[1], eased),
    THREE.MathUtils.lerp(a.pos[2], b.pos[2], eased)
  )
  const look = new THREE.Vector3(
    THREE.MathUtils.lerp(a.look[0], b.look[0], eased),
    THREE.MathUtils.lerp(a.look[1], b.look[1], eased),
    THREE.MathUtils.lerp(a.look[2], b.look[2], eased)
  )
  return { pos, look }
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
  camera.position.set(0, 6, 44)

  renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.8))
  renderer.setSize(window.innerWidth, window.innerHeight)
  renderer.setClearColor(BG, 1)
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.1
  renderer.outputColorSpace = THREE.SRGBColorSpace
  container.value.appendChild(renderer.domElement)

  clock = new THREE.Clock()

  lights.ambient = new THREE.AmbientLight(0x223344, 0.7)
  scene.add(lights.ambient)

  lights.dir = new THREE.DirectionalLight(0xffffff, 0.55)
  lights.dir.position.set(0, 40, 25)
  scene.add(lights.dir)

  lights.green = new THREE.PointLight(GREEN, 90, 160, 1.6)
  lights.green.position.set(-28, 12, 6)
  scene.add(lights.green)

  lights.red = new THREE.PointLight(RED, 70, 160, 1.6)
  lights.red.position.set(28, -8, 4)
  scene.add(lights.red)

  gridFloor = new THREE.GridHelper(360, 72, GREEN, 0x123029)
  gridFloor.position.y = -19
  gridFloor.material.transparent = true
  gridFloor.material.opacity = 0.22
  scene.add(gridFloor)

  PANEL_CONFIG.forEach((cfg) => {
    const p = createChartPanel(cfg)
    panels.push(p)
    scene.add(p)
  })

  createParticles()

  composer = new EffectComposer(renderer)
  composer.addPass(new RenderPass(scene, camera))
  const bloom = new UnrealBloomPass(
    new THREE.Vector2(window.innerWidth, window.innerHeight),
    0.75,
    0.55,
    0.18
  )
  composer.addPass(bloom)

  window.addEventListener('resize', onResize)
  window.addEventListener('mousemove', onMouseMove)

  animate()
}

const animate = () => {
  rafId = requestAnimationFrame(animate)

  const t = clock.getElapsedTime()
  const dt = Math.min(clock.getDelta(), 0.05)

  const shot = getShotState(t)

  parallax.x += (mouse.x * 3.2 - parallax.x) * 0.04
  parallax.y += (mouse.y * 2.2 - parallax.y) * 0.04

  camera.position.set(shot.pos.x + parallax.x, shot.pos.y + parallax.y, shot.pos.z)
  camera.lookAt(shot.look)

  panels.forEach((p, idx) => {
    const u = p.userData
    p.position.y = u.baseY + Math.sin(t * 0.6 + u.phase) * 0.7
    p.rotation.y = u.baseRotY + Math.sin(t * 0.25 + idx) * 0.06
    p.rotation.x = Math.sin(t * 0.4 + idx * 1.3) * 0.02

    const pulse = 2.3 + Math.sin(t * 2.4 + idx) * 0.8
    u.tubeMat.emissiveIntensity = pulse
    u.dotMat.emissiveIntensity = 3 + Math.sin(t * 4 + idx) * 1.6
  })

  if (particles) {
    const pos = particleGeo.attributes.position.array
    for (let i = 0; i < particleSpeeds.length; i++) {
      const i3 = i * 3
      pos[i3 + 1] += particleSpeeds[i] * dt * 1.8
      if (pos[i3 + 1] > 40) pos[i3 + 1] = -40
    }
    particleGeo.attributes.position.needsUpdate = true
    particles.rotation.y = t * 0.01
  }

  if (lights.green) {
    lights.green.position.x = -28 + Math.sin(t * 0.5) * 8
    lights.green.position.z = 6 + Math.cos(t * 0.4) * 6
  }
  if (lights.red) {
    lights.red.position.x = 28 + Math.cos(t * 0.45) * 8
    lights.red.position.z = 4 + Math.sin(t * 0.5) * 6
  }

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
