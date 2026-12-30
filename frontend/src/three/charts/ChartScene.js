import * as THREE from 'three'
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js'
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js'
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js'
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js'
import { disposeObject, mulberry32 } from '../helpers'
import {
  getSceneDpr,
  isLowPowerDevice,
  LOW_POWER_FRAME_MS,
  prefersReducedMotion,
} from '../../utils/sceneQuality'
import { buildChart } from './chart'
import {
  ACCENT,
  BG,
  FULL_DUST_COUNT,
  GREEN,
  LOW_POWER_DUST_COUNT,
  RED,
} from './config'
import { buildLabels } from './labels'

const CAMERA_FOV = 46
const CAMERA_NEAR = 0.1
const CAMERA_FAR = 600
const CAMERA_VIEW_WIDTH = 92
const CAMERA_MIN_DISTANCE = 54
const CAMERA_BASE_Y = 8.5
const CAMERA_LOOK_AT = { x: 0, y: 3.5, z: 0 }
const FOG_DENSITY = 0.0075
const BLOOM_STRENGTH = 0.62
const BLOOM_RADIUS = 0.55
const BLOOM_THRESHOLD = 0.28
const TONE_EXPOSURE = 1.05
const POINTER_SMOOTHING = 0.06
const CHART_ROTATION_X = 0.055
const CHART_ROTATION_Y = 0.11
const CAMERA_PARALLAX_X = 1.6
const CAMERA_PARALLAX_Y = 1.1
const LOOK_PARALLAX_X = 0.6
const DUST_SEED = 777
const DUST_WIDTH = 180
const DUST_HEIGHT = 40
const DUST_DEPTH = 100

export class ChartScene {
  constructor(container) {
    this.container = container
    this.scene = null
    this.camera = null
    this.renderer = null
    this.composer = null
    this.bloomPass = null
    this.chart = null
    this.chartMeta = null
    this.labels = {}
    this.disposed = false
    this.rafId = 0
    this.lowPower = false
    this.reducedMotion = false
    this.onContextLost = null
    this.pointer = { x: 0, y: 0 }
    this.smoothed = { x: 0, y: 0 }

    try {
      this.init()
    } catch (error) {
      this.cleanup()
      throw error
    }
  }

  init() {
    if (!this.container) return
    this.scene = new THREE.Scene()
    this.scene.fog = new THREE.FogExp2(BG, FOG_DENSITY)

    const width = window.innerWidth
    const height = window.innerHeight
    this.camera = new THREE.PerspectiveCamera(CAMERA_FOV, width / height, CAMERA_NEAR, CAMERA_FAR)
    this.camera.position.set(0, CAMERA_BASE_Y, this.getCameraDistance())
    this.camera.lookAt(CAMERA_LOOK_AT.x, CAMERA_LOOK_AT.y, CAMERA_LOOK_AT.z)
    this.lowPower = isLowPowerDevice()
    this.reducedMotion = prefersReducedMotion()
    const dpr = getSceneDpr(this.lowPower)

    this.createRenderer(dpr)
    this.createComposer(dpr, width, height)
    this.createLights()
    this.chartMeta = buildChart()
    this.chart = this.chartMeta.group
    this.scene.add(this.chart)
    this.labels = buildLabels(this.scene, this.chart, this.chartMeta)
    this.refreshLabelsWhenFontsReady()
    this.createDust()
    this.bindPointer()
    window.addEventListener('resize', this.handleResize)
    this.startLoop()
  }

  createRenderer(dpr) {
    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.lowPower,
      powerPreference: this.lowPower ? 'default' : 'high-performance',
    })
    this.renderer.setPixelRatio(dpr)
    this.renderer.setSize(window.innerWidth, window.innerHeight)
    this.renderer.setClearColor(BG, 1)
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping
    this.renderer.toneMappingExposure = TONE_EXPOSURE
    this.renderer.outputColorSpace = THREE.SRGBColorSpace
    this.container.appendChild(this.renderer.domElement)
    this.onContextLost = (event) => {
      event.preventDefault()
      this.cleanup()
    }
    this.renderer.domElement.addEventListener('webglcontextlost', this.onContextLost, false)
  }

  createComposer(dpr, width, height) {
    if (this.lowPower) return
    this.composer = new EffectComposer(this.renderer)
    this.composer.setPixelRatio(dpr)
    this.composer.setSize(width, height)
    this.composer.addPass(new RenderPass(this.scene, this.camera))
    this.bloomPass = new UnrealBloomPass(
      new THREE.Vector2(width, height),
      BLOOM_STRENGTH,
      BLOOM_RADIUS,
      BLOOM_THRESHOLD
    )
    this.composer.addPass(this.bloomPass)
    this.composer.addPass(new OutputPass())
  }

  createLights() {
    this.scene.add(new THREE.AmbientLight(0x3a4a6a, 0.85))
    const directional = new THREE.DirectionalLight(0xffffff, 0.8)
    directional.position.set(-20, 40, 30)
    this.scene.add(directional)
    const greenLight = new THREE.PointLight(GREEN, 110, 180, 1.5)
    greenLight.position.set(-26, 14, 20)
    this.scene.add(greenLight)
    const redLight = new THREE.PointLight(RED, 85, 180, 1.5)
    redLight.position.set(26, 8, 18)
    this.scene.add(redLight)
    const accentLight = new THREE.PointLight(ACCENT, 70, 160, 1.5)
    accentLight.position.set(0, 18, 26)
    this.scene.add(accentLight)
  }

  refreshLabels() {
    this.labels = buildLabels(this.scene, this.chart, this.chartMeta, this.labels)
  }

  refreshLabelsWhenFontsReady() {
    if (!document.fonts?.ready) return
    document.fonts.ready.then(() => {
      if (!this.disposed) this.refreshLabels()
    })
  }

  createDust() {
    const geometry = new THREE.BufferGeometry()
    const count = this.lowPower ? LOW_POWER_DUST_COUNT : FULL_DUST_COUNT
    const positions = new Float32Array(count * 3)
    const random = mulberry32(DUST_SEED)
    for (let index = 0; index < count; index++) {
      positions[index * 3] = (random() - 0.5) * DUST_WIDTH
      positions[index * 3 + 1] = random() * DUST_HEIGHT - 4
      positions[index * 3 + 2] = (random() - 0.5) * DUST_DEPTH - 10
    }
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3))
    const material = new THREE.PointsMaterial({
      color: 0x7f8cff,
      size: 0.14,
      transparent: true,
      opacity: 0.5,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
    this.scene.add(new THREE.Points(geometry, material))
  }

  bindPointer() {
    window.addEventListener('pointermove', this.handlePointerMove, { passive: true })
    window.addEventListener('pointerleave', this.handlePointerLeave)
  }

  handlePointerMove = (event) => {
    this.pointer.x = (event.clientX / window.innerWidth) * 2 - 1
    this.pointer.y = (event.clientY / window.innerHeight) * 2 - 1
  }

  handlePointerLeave = () => {
    this.pointer.x = 0
    this.pointer.y = 0
  }

  getCameraDistance() {
    const aspect = window.innerWidth / window.innerHeight
    const fovRadians = (CAMERA_FOV * Math.PI) / 180
    const needed = CAMERA_VIEW_WIDTH / (2 * Math.tan(fovRadians / 2) * aspect)
    return Math.max(CAMERA_MIN_DISTANCE, needed)
  }

  handleResize = () => {
    if (!this.renderer || !this.camera) return
    const width = window.innerWidth
    const height = window.innerHeight
    this.camera.aspect = width / height
    this.camera.position.z = this.getCameraDistance()
    this.camera.updateProjectionMatrix()
    this.renderer.setSize(width, height)
    this.composer?.setSize(width, height)
    this.bloomPass?.setSize(width, height)
    if (this.reducedMotion) this.renderFrame()
  }

  updatePointer() {
    if (this.reducedMotion) {
      this.smoothed.x = 0
      this.smoothed.y = 0
      return
    }
    this.smoothed.x += (this.pointer.x - this.smoothed.x) * POINTER_SMOOTHING
    this.smoothed.y += (this.pointer.y - this.smoothed.y) * POINTER_SMOOTHING
  }

  renderFrame() {
    this.updatePointer()
    this.chart.rotation.y = this.smoothed.x * CHART_ROTATION_Y
    this.chart.rotation.x = this.smoothed.y * CHART_ROTATION_X
    this.camera.position.x = this.smoothed.x * CAMERA_PARALLAX_X
    this.camera.position.y = CAMERA_BASE_Y - this.smoothed.y * CAMERA_PARALLAX_Y
    this.camera.lookAt(
      this.smoothed.x * LOOK_PARALLAX_X,
      CAMERA_LOOK_AT.y,
      CAMERA_LOOK_AT.z
    )
    if (this.composer) this.composer.render()
    else this.renderer.render(this.scene, this.camera)
  }

  startLoop() {
    if (this.reducedMotion) {
      this.renderFrame()
      return
    }
    let lastFrame = 0
    const animate = (now = 0) => {
      this.rafId = requestAnimationFrame(animate)
      if (this.lowPower) {
        if (now - lastFrame < LOW_POWER_FRAME_MS) return
        lastFrame = now
      }
      this.renderFrame()
    }
    this.rafId = requestAnimationFrame(animate)
  }

  cleanup() {
    if (this.disposed) return
    this.disposed = true
    cancelAnimationFrame(this.rafId)
    window.removeEventListener('resize', this.handleResize)
    window.removeEventListener('pointermove', this.handlePointerMove)
    window.removeEventListener('pointerleave', this.handlePointerLeave)
    if (this.renderer?.domElement && this.onContextLost) {
      this.renderer.domElement.removeEventListener('webglcontextlost', this.onContextLost)
    }
    if (this.scene) disposeObject(this.scene)
    this.composer?.dispose()
    this.renderer?.dispose()
    this.renderer?.forceContextLoss?.()
    this.renderer?.domElement?.remove()
    this.composer = null
    this.bloomPass = null
    this.renderer = null
    this.scene = null
    this.camera = null
    this.chart = null
    this.chartMeta = null
    this.labels = {}
  }
}
