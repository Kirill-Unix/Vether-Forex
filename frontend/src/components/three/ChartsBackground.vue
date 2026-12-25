<template>
  <div ref="container" class="fixed inset-0 z-0 pointer-events-none"></div>
</template>

<script setup>
import { ref, onMounted, onUnmounted } from 'vue'
import * as THREE from 'three'
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js'
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js'
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js'
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js'

const container = ref(null)

const GREEN = 0x0ecb81
const GREEN_LIGHT = 0x35e0a1
const RED = 0xf6465d
const ACCENT = 0xa29bfe
const BG = 0x05070d
const FLOOR_Y = -9

let scene, camera, renderer, composer, bloomPass, chart
let rafId = 0
let onResizeHandler = null
let onPointerMove = null
let onPointerLeave = null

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

  const targetRange = 21
  const scaleY = targetRange / (max - min)
  const mid = (max + min) / 2
  const centerY = 4
  const mapY = (v) => (v - mid) * scaleY + centerY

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

  const unit = new THREE.BoxGeometry(1, 1, 1)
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
  for (let i = 0; i < count; i++) {
    const from = Math.max(0, i - period + 1)
    let sum = 0
    for (let j = from; j <= i; j++) sum += candles[j].close
    const avg = sum / (i - from + 1)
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
  const maTube = new THREE.Mesh(new THREE.TubeGeometry(maCurve, 400, 0.075, 6, false), maMat)
  group.add(maTube)

  const glowMat = new THREE.MeshBasicMaterial({
    color: ACCENT,
    transparent: true,
    opacity: 0.14,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  })
  const maGlow = new THREE.Mesh(new THREE.TubeGeometry(maCurve, 220, 0.26, 6, false), glowMat)
  group.add(maGlow)

  const rMa = new THREE.Mesh(
    new THREE.TubeGeometry(maCurve, 180, 0.075, 5, false),
    new THREE.MeshBasicMaterial({ color: ACCENT, transparent: true, opacity: 0.12, depthWrite: false })
  )
  rMa.scale.y = -1
  rMa.position.y = FLOOR_Y * 2
  group.add(rMa)

  const volGeo = new THREE.BoxGeometry(0.66, 1, 0.5)
  const volGreen = new THREE.MeshStandardMaterial({ color: GREEN, emissive: GREEN, emissiveIntensity: 0.45, transparent: true, opacity: 0.55, roughness: 0.5 })
  const volRed = new THREE.MeshStandardMaterial({ color: RED, emissive: RED, emissiveIntensity: 0.45, transparent: true, opacity: 0.55, roughness: 0.5 })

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

  group.userData = { totalWidth, unit, wickGeo, bodyGeo }
  return group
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

  renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
  renderer.setSize(w, h)
  renderer.setClearColor(BG, 1)
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.05
  renderer.outputColorSpace = THREE.SRGBColorSpace
  container.value.appendChild(renderer.domElement)

  composer = new EffectComposer(renderer)
  composer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
  composer.setSize(w, h)
  composer.addPass(new RenderPass(scene, camera))
  bloomPass = new UnrealBloomPass(new THREE.Vector2(w, h), 0.62, 0.55, 0.28)
  composer.addPass(bloomPass)
  composer.addPass(new OutputPass())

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

  chart = buildChart()
  scene.add(chart)

  const dustGeo = new THREE.BufferGeometry()
  const dustCount = 420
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
    if (!renderer || !camera || !composer) return
    const nw = window.innerWidth
    const nh = window.innerHeight
    camera.aspect = nw / nh
    camera.position.z = getCameraDistance()
    camera.updateProjectionMatrix()
    renderer.setSize(nw, nh)
    composer.setSize(nw, nh)
    bloomPass.setSize(nw, nh)
  }
  window.addEventListener('resize', onResizeHandler)

  const animate = () => {
    rafId = requestAnimationFrame(animate)

    smoothed.x += (pointer.x - smoothed.x) * 0.06
    smoothed.y += (pointer.y - smoothed.y) * 0.06

    chart.rotation.y = smoothed.x * 0.11
    chart.rotation.x = smoothed.y * 0.055

    camera.position.x = smoothed.x * 1.6
    camera.position.y = 8.5 - smoothed.y * 1.1
    camera.lookAt(smoothed.x * 0.6, 3.5, 0)

    composer.render()
  }

  animate()
}

const cleanup = () => {
  cancelAnimationFrame(rafId)
  if (onResizeHandler) window.removeEventListener('resize', onResizeHandler)
  if (onPointerMove) window.removeEventListener('pointermove', onPointerMove)
  if (onPointerLeave) window.removeEventListener('pointerleave', onPointerLeave)
  scene?.traverse((obj) => {
    if (obj.geometry) obj.geometry.dispose()
    if (obj.material) {
      if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose())
      else obj.material.dispose()
    }
  })
  composer?.dispose()
  renderer?.dispose()
  renderer?.domElement?.remove()
}

onMounted(() => init())
onUnmounted(() => cleanup())
</script>
