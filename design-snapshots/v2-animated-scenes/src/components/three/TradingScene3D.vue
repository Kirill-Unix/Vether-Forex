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

const SCENE_DURATION = 6.4

const clamp01 = (v) => Math.max(0, Math.min(1, v))
const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3)
const easeOutBack = (t) => {
  const c1 = 1.70158
  const c3 = c1 + 1
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2)
}
const smoothstep = (t) => t * t * (3 - 2 * t)

const SCENES = [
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
      { p: 0.35, pos: [-14, -4, 24], look: [-2, 0, 0], roll: 0.05 },
      { p: 0.7, pos: [10, 5, 24], look: [4, 4, 0], roll: -0.05 },
      { p: 1.0, pos: [0, 2, 40], look: [0, 3, 0], roll: 0 },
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
      { p: 0.0, pos: [0, 6, 36], look: [0, 2, 0], roll: 0 },
      { p: 0.35, pos: [14, 4, 22], look: [4, -2, 0], roll: -0.07 },
      { p: 0.7, pos: [-10, -6, 24], look: [-4, -5, 0], roll: 0.06 },
      { p: 1.0, pos: [0, -2, 40], look: [0, -3, 0], roll: 0 },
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
      { p: 0.4, pos: [0, 0, 19], look: [0, 0, 0], roll: 0 },
      { p: 0.75, pos: [12, 3, 24], look: [4, 2, 0], roll: -0.05 },
      { p: 1.0, pos: [0, 0, 38], look: [0, 0, 0], roll: 0 },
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
      { p: 0.3, pos: [-6, 6, 25], look: [0, 0, 0], roll: 0.08 },
      { p: 0.55, pos: [8, -5, 21], look: [0, 0, 0], roll: -0.08 },
      { p: 0.8, pos: [-4, 2, 29], look: [0, 0, 0], roll: 0.03 },
      { p: 1.0, pos: [0, 0, 42], look: [0, 0, 0], roll: 0 },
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
      { p: 0.0, pos: [0, -8, 32], look: [0, 0, 0], roll: 0 },
      { p: 0.4, pos: [16, 2, 23], look: [4, 2, 0], roll: -0.06 },
      { p: 0.7, pos: [-12, 8, 27], look: [-2, 4, 0], roll: 0.05 },
      { p: 1.0, pos: [0, 4, 44], look: [0, 2, 0], roll: 0 },
    ],
  },
]

let scene, camera, renderer, composer, bloomPass, clock
let rafId
let scenes = []
let particles, particleGeo, particleSpeeds
let gridFloor
let keyLight, accentLight, flashLight

let active = 0
let sceneTime = 0
let elapsed = 0
let flash = 0
let burst = 0
let dir = 1

const mouse = { x: 0, y: 0 }
const parallax = { x: 0, y: 0 }
const tmpVec = new THREE.Vector3()
const tmpLook = new THREE.Vector3()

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
    const delay = 0.12 + i * 0.085

    const wickLen = c.high - c.low
    const wick = new THREE.Mesh(unitBox, mat)
    wick.position.set(x, (c.high + c.low) / 2, 0.04)
    wick.scale.set(0, 0, 0)
    group.add(wick)
    animated.push({
      mesh: wick,
      sx: 0.07,
      sy: wickLen,
      sz: 0.07,
      delay,
    })

    const body = new THREE.Mesh(unitBox, mat)
    body.position.set(x, (c.open + c.close) / 2, 0.12)
    body.scale.set(0, 0, 0)
    group.add(body)
    animated.push({
      mesh: body,
      sx: 0.8,
      sy: c.body,
      sz: 0.14,
      delay: delay + 0.03,
    })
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

  const firstBull = candlesData.filter((c) => c.bullish).length >= count / 2
  group.userData = {
    cfg,
    candles: animated,
    tubeGeo,
    tubeMat,
    totalIndices,
    dot: lastDot,
    dotMat,
    lastDelay: 0.12 + (count - 1) * 0.085,
    accent: cfg.accent,
    neon: cfg.neon,
    directionSign: firstBull ? 1 : -1,
  }

  return group
}

const resetScene = (g) => {
  const ud = g.userData
  ud.candles.forEach((c) => c.mesh.scale.set(0, 0, 0))
  ud.tubeGeo.setDrawRange(0, 0)
  ud.dot.visible = false
  ud.dot.scale.setScalar(1)
  g.scale.setScalar(0.94)
  g.rotation.set(0, 0, 0)
  g.position.set(0, 0, 0)
}

const activateScene = (idx) => {
  const g = scenes[idx]
  resetScene(g)
  g.visible = true

  const accent = g.userData.accent
  keyLight.color.setHex(accent)
  accentLight.color.setHex(accent)
  flashLight.color.setHex(accent)
  if (gridFloor?.material) {
    gridFloor.material.color.setHex(accent)
  }

  flash = 1
  burst = 1
  dir = idx % 2 === 0 ? 1 : -1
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

  renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.8))
  renderer.setSize(window.innerWidth, window.innerHeight)
  renderer.setClearColor(BG, 1)
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.1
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

  SCENES.forEach((cfg) => {
    const g = buildScenePanel(cfg)
    g.visible = false
    scene.add(g)
    scenes.push(g)
  })

  createParticles()

  composer = new EffectComposer(renderer)
  composer.addPass(new RenderPass(scene, camera))
  bloomPass = new UnrealBloomPass(
    new THREE.Vector2(window.innerWidth, window.innerHeight),
    0.75,
    0.55,
    0.18
  )
  composer.addPass(bloomPass)

  window.addEventListener('resize', onResize)
  window.addEventListener('mousemove', onMouseMove)

  activateScene(0)
  animate()
}

const updateScene = (dt) => {
  sceneTime += dt

  if (sceneTime >= SCENE_DURATION) {
    scenes[active].visible = false
    active = (active + 1) % scenes.length
    sceneTime = 0
    activateScene(active)
  }

  const g = scenes[active]
  const ud = g.userData
  const st = sceneTime

  const enterU = easeOutCubic(clamp01(st / 0.45))
  const remain = SCENE_DURATION - st
  const exitU = remain < 0.5 ? 1 - remain / 0.5 : 0

  g.scale.setScalar(0.94 + 0.06 * enterU - exitU * 0.12)
  g.rotation.y = exitU * 0.3 * dir
  g.rotation.x = Math.sin(st * 0.7) * 0.012
  g.position.y = Math.sin(st * 0.9) * 0.22

  ud.candles.forEach((c) => {
    const e = clamp01((st - c.delay) / 0.3)
    if (e <= 0) {
      c.mesh.scale.set(0, 0, 0)
      return
    }
    const sc = easeOutCubic(e)
    const sy = easeOutBack(e)
    c.mesh.scale.set(c.sx * sc, c.sy * Math.max(sy, 0.0001), c.sz * sc)
  })

  const growStart = 0.35
  const growEnd = ud.lastDelay + 0.35
  const p = clamp01((st - growStart) / Math.max(0.1, growEnd - growStart))
  ud.tubeGeo.setDrawRange(0, Math.floor((p * ud.totalIndices) / 3) * 3)

  ud.dot.visible = p > 0.995
  if (ud.dot.visible) {
    const pulse = 1 + Math.sin(st * 9) * 0.22
    ud.dot.scale.setScalar(pulse)
    ud.dotMat.emissiveIntensity = 3.6 + Math.sin(st * 9) * 1.6
  }

  ud.tubeMat.emissiveIntensity = 2.2 + Math.sin(st * 2.6) * 0.7

  return exitU
}

const animate = () => {
  rafId = requestAnimationFrame(animate)

  const dt = Math.min(clock.getDelta(), 0.05)
  elapsed += dt

  const exitU = updateScene(dt)

  flash = Math.max(0, flash - dt * 2.2)
  burst = Math.max(0, burst - dt * 1.6)

  const g = scenes[active]
  const progress = clamp01(sceneTime / (SCENE_DURATION - 0.4))
  const { roll: baseRoll } = sampleKeyframes(g.userData.cfg.kf, progress)

  parallax.x += (mouse.x * 2.4 - parallax.x) * 0.04
  parallax.y += (mouse.y * 1.6 - parallax.y) * 0.04

  camera.position.copy(tmpVec)
  camera.position.x += parallax.x + Math.sin(elapsed * 1.6) * 0.18
  camera.position.y += parallax.y + Math.sin(elapsed * 2.1) * 0.22

  camera.position.lerp(new THREE.Vector3(0, 0, 15), exitU * 0.42)
  camera.position.lerp(new THREE.Vector3(0, 0, 16), (1 - easeOutCubic(clamp01(sceneTime / 0.45))) * 0.82)

  const roll = baseRoll + Math.sin(elapsed * 1.3) * 0.012 + exitU * 0.12 * dir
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
  if (bloomPass) bloomPass.strength = 0.72 + flash * 0.6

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
