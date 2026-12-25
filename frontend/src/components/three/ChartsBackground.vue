<template>
  <div ref="container" class="fixed inset-0 z-0 pointer-events-none"></div>
</template>

<script setup>
import { ref, onMounted, onUnmounted } from 'vue'
import * as THREE from 'three'

const container = ref(null)

const GREEN = 0x0ecb81
const GREEN_LIGHT = 0x35e0a1
const RED = 0xf6465d
const BG = 0x05070d

let scene, camera, renderer
let onResizeHandler = null

const mulberry32 = (a) => {
  return function () {
    let t = (a += 0x6d2b79f5)
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const buildCandleRow = ({ z, scale, seed, bias, count, inten }) => {
  const group = new THREE.Group()
  const rand = mulberry32(seed)
  const spacing = 1.6

  const greenMat = new THREE.MeshStandardMaterial({
    color: GREEN,
    emissive: GREEN,
    emissiveIntensity: inten,
    roughness: 0.4,
    metalness: 0.2,
  })
  const redMat = new THREE.MeshStandardMaterial({
    color: RED,
    emissive: RED,
    emissiveIntensity: inten,
    roughness: 0.4,
    metalness: 0.2,
  })

  const unit = new THREE.BoxGeometry(1, 1, 1)
  const candles = []
  let prev = 0

  for (let i = 0; i < count; i++) {
    const drift = bias * 0.55
    const noise = Math.abs(bias) < 0.5 ? 2.4 : 1.5
    const delta = (rand() - 0.5) * noise + drift
    const open = prev
    const close = open + delta
    const body = Math.max(Math.abs(close - open), 0.22)
    const high = Math.max(open, close) + 0.25 + rand() * 1.0
    const low = Math.min(open, close) - 0.25 - rand() * 1.0
    candles.push({ open, close, body, high, low })
    prev = close
  }

  const mid = (Math.min(...candles.map((c) => c.low)) + Math.max(...candles.map((c) => c.high))) / 2

  candles.forEach((c, i) => {
    const x = (i - (count - 1) / 2) * spacing
    const mat = c.close >= c.open ? greenMat : redMat
    const yOpen = c.open - mid
    const yClose = c.close - mid
    const yHigh = c.high - mid
    const yLow = c.low - mid

    const wick = new THREE.Mesh(unit, mat)
    wick.position.set(x, (yHigh + yLow) / 2, z)
    wick.scale.set(0.07, yHigh - yLow, 0.07)
    group.add(wick)

    const bodyMesh = new THREE.Mesh(unit, mat)
    bodyMesh.position.set(x, (yOpen + yClose) / 2, z)
    bodyMesh.scale.set(0.8, c.body, 0.14)
    group.add(bodyMesh)
  })

  const pts = candles.map((c, i) => {
    const x = (i - (count - 1) / 2) * spacing
    return new THREE.Vector3(x, c.close - mid, z + 0.25)
  })
  const curve = new THREE.CatmullRomCurve3(pts)
  const tubeMat = new THREE.MeshStandardMaterial({
    color: bias >= 0 ? GREEN_LIGHT : RED,
    emissive: bias >= 0 ? GREEN_LIGHT : RED,
    emissiveIntensity: 2.2,
    roughness: 0.25,
    metalness: 0.1,
  })
  group.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 180, 0.08, 5, false), tubeMat))

  group.scale.setScalar(scale)
  return group
}

const init = () => {
  if (!container.value) return

  scene = new THREE.Scene()
  scene.fog = new THREE.FogExp2(BG, 0.011)

  const w = window.innerWidth
  const h = window.innerHeight

  camera = new THREE.PerspectiveCamera(50, w / h, 0.1, 600)
  camera.position.set(0, 13, 46)
  camera.lookAt(0, 2, -10)

  renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
  renderer.setSize(w, h)
  renderer.setClearColor(BG, 1)
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.05
  renderer.outputColorSpace = THREE.SRGBColorSpace
  container.value.appendChild(renderer.domElement)

  scene.add(new THREE.AmbientLight(0x334455, 0.9))

  const dirLight = new THREE.DirectionalLight(0xffffff, 0.55)
  dirLight.position.set(0, 40, 25)
  scene.add(dirLight)

  const greenLight = new THREE.PointLight(GREEN, 70, 160, 1.6)
  greenLight.position.set(-28, 14, 16)
  scene.add(greenLight)

  const redLight = new THREE.PointLight(RED, 55, 160, 1.6)
  redLight.position.set(28, -6, 12)
  scene.add(redLight)

  const grid = new THREE.GridHelper(420, 84, GREEN, 0x0d1f1a)
  grid.position.y = -9
  grid.material.transparent = true
  grid.material.opacity = 0.22
  scene.add(grid)

  const rows = [
    { z: 6, scale: 1.05, seed: 12, bias: 1.4, count: 30, inten: 1.6 },
    { z: -12, scale: 0.85, seed: 27, bias: -1.2, count: 30, inten: 1.2 },
    { z: -30, scale: 0.7, seed: 44, bias: 1.0, count: 28, inten: 0.9 },
  ]

  rows.forEach((r) => {
    const row = buildCandleRow(r)
    row.position.y = 1.5
    scene.add(row)
  })

  renderer.render(scene, camera)

  onResizeHandler = () => {
    if (!renderer || !camera) return
    const nw = window.innerWidth
    const nh = window.innerHeight
    camera.aspect = nw / nh
    camera.updateProjectionMatrix()
    renderer.setSize(nw, nh)
    renderer.render(scene, camera)
  }
  window.addEventListener('resize', onResizeHandler)
}

const cleanup = () => {
  if (onResizeHandler) window.removeEventListener('resize', onResizeHandler)
  scene?.traverse((obj) => {
    if (obj.geometry) obj.geometry.dispose()
    if (obj.material) {
      if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose())
      else obj.material.dispose()
    }
  })
  renderer?.dispose()
}

onMounted(() => init())
onUnmounted(() => cleanup())
</script>
