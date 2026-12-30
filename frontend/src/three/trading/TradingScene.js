import * as THREE from 'three'
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js'
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js'
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js'
import {
  getSceneDpr,
  isLowPowerDevice,
  LOW_POWER_FRAME_MS,
  prefersReducedMotion,
} from '../../utils/sceneQuality'
import { clamp01, easeOutCubic, smoothstep } from '../helpers'
import { LeaderboardBoard } from './board'
import {
  BG,
  CENTER_15,
  CENTER_16,
  CHART_CFG,
  DECK,
  GREEN,
  GREEN_LIGHT,
  RED,
  SAT_CFG,
  SAT_PLACEMENTS,
} from './config'
import { buildScenePanel, resetScene, updateChart } from './panels'
import { createParticleField, updateParticleField } from './particles'
import { RaceWorld } from './RaceWorld'
import { paintLabel } from './textures'

const CAMERA_FOV = 58
const CAMERA_NEAR = 0.1
const CAMERA_FAR = 3000
const FOG_DENSITY = 0.0011
const BLOOM_STRENGTH = 0.85
const BLOOM_RADIUS = 0.62
const BLOOM_THRESHOLD = 0.15
const MSAA_SAMPLES = 4
const FLASH_DECAY = 2.8
const BURST_DECAY = 1.8
const FLASH_INTENSITY = 90
const KEY_LIGHT_X = -26
const KEY_LIGHT_Z = 14
const ACCENT_LIGHT_X = 26
const ACCENT_LIGHT_Z = 12
const RENDER_DELTA_LIMIT = 0.05
const MOON_CHART_INDEX = 5

export class TradingScene {
  constructor(container) {
    this.container = container
    this.scene = null
    this.camera = null
    this.renderer = null
    this.composer = null
    this.bloomPass = null
    this.clock = null
    this.rafId = 0
    this.lowPower = false
    this.reducedMotion = false
    this.disposed = false
    this.onContextLost = null
    this.chartGroups = []
    this.satGroups = []
    this.particles = null
    this.gridFloor = null
    this.keyLight = null
    this.accentLight = null
    this.flashLight = null
    this.raceWorld = null
    this.board = null
    this.deckIdx = 0
    this.sceneTime = 0
    this.elapsed = 0
    this.effects = { flash: 0, burst: 0 }
    this.dir = 1
    this.currentAccent = GREEN
    this.currentNeon = GREEN_LIGHT
    this.activeChart = null
    this.chartVariantTick = 0
    this.camSmoothInit = false
    this.camSmoothPos = new THREE.Vector3()
    this.camSmoothLook = new THREE.Vector3()
    this.tmpVec = new THREE.Vector3()
    this.tmpLook = new THREE.Vector3()

    try {
      this.init()
    } catch (error) {
      this.cleanup()
      throw error
    }
  }

  init() {
    if (!this.container) return
    this.lowPower = isLowPowerDevice()
    this.reducedMotion = prefersReducedMotion()

    this.scene = new THREE.Scene()
    this.scene.fog = new THREE.FogExp2(BG, FOG_DENSITY)
    this.camera = new THREE.PerspectiveCamera(
      CAMERA_FOV,
      window.innerWidth / window.innerHeight,
      CAMERA_NEAR,
      CAMERA_FAR
    )
    this.camera.position.set(0, 0, 36)
    const dpr = getSceneDpr(this.lowPower)
    this.createRenderer(dpr)
    this.createLights()
    this.createChartPanels()
    this.createSatellites()
    this.particles = createParticleField(this.scene, this.lowPower)
    this.board = new LeaderboardBoard(this.scene)
    this.raceWorld = new RaceWorld(this.scene, this.board, this.effects)
    this.scene.add(this.board.group)
    this.createComposer(dpr)

    window.addEventListener('resize', this.handleResize)
    this.switchTo(0)
    this.startLoop()
  }

  createRenderer(dpr) {
    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.lowPower,
      alpha: false,
      powerPreference: this.lowPower ? 'default' : 'high-performance',
    })
    this.renderer.setPixelRatio(dpr)
    this.renderer.setSize(window.innerWidth, window.innerHeight)
    this.renderer.setClearColor(BG, 1)
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping
    this.renderer.toneMappingExposure = 1.12
    this.renderer.outputColorSpace = THREE.SRGBColorSpace
    this.container.appendChild(this.renderer.domElement)
    this.onContextLost = (event) => {
      event.preventDefault()
      this.cleanup()
    }
    this.renderer.domElement.addEventListener('webglcontextlost', this.onContextLost, false)
    this.clock = new THREE.Clock()
  }

  createLights() {
    this.scene.add(new THREE.AmbientLight(0x223344, 0.8))
    const directionalLight = new THREE.DirectionalLight(0xffffff, 0.5)
    directionalLight.position.set(0, 60, 25)
    this.scene.add(directionalLight)

    this.keyLight = new THREE.PointLight(GREEN, 90, 160, 1.6)
    this.keyLight.position.set(KEY_LIGHT_X, 12, KEY_LIGHT_Z)
    this.scene.add(this.keyLight)
    this.accentLight = new THREE.PointLight(RED, 70, 160, 1.6)
    this.accentLight.position.set(ACCENT_LIGHT_X, -8, ACCENT_LIGHT_Z)
    this.scene.add(this.accentLight)
    this.flashLight = new THREE.PointLight(GREEN, 0, 200, 1.4)
    this.flashLight.position.set(0, 2, 14)
    this.scene.add(this.flashLight)

    this.gridFloor = new THREE.GridHelper(420, 84, GREEN, 0x123029)
    this.gridFloor.position.y = -21
    this.gridFloor.material.transparent = true
    this.gridFloor.material.opacity = 0.18
    this.scene.add(this.gridFloor)
  }

  createChartPanels() {
    CHART_CFG.forEach((cfg) => {
      const group = buildScenePanel(cfg)
      group.visible = false
      this.scene.add(group)
      this.chartGroups.push(group)
    })
  }

  createSatellites() {
    SAT_CFG.forEach((cfg, index) => {
      const group = buildScenePanel(cfg)
      const placement = SAT_PLACEMENTS[index]
      group.userData.basePos = new THREE.Vector3(...placement.pos)
      group.userData.baseRotY = placement.rotY
      group.userData.baseScale = placement.scale
      group.position.copy(group.userData.basePos)
      group.rotation.y = placement.rotY
      group.scale.setScalar(placement.scale)
      group.visible = false
      this.scene.add(group)
      this.satGroups.push(group)
    })
  }

  createComposer(dpr) {
    if (this.lowPower) return
    const width = window.innerWidth
    const height = window.innerHeight
    const renderTarget = new THREE.WebGLRenderTarget(Math.floor(width * dpr), Math.floor(height * dpr), {
      type: THREE.HalfFloatType,
      samples: MSAA_SAMPLES,
    })
    this.composer = new EffectComposer(this.renderer, renderTarget)
    this.composer.addPass(new RenderPass(this.scene, this.camera))
    this.bloomPass = new UnrealBloomPass(
      new THREE.Vector2(width, height),
      BLOOM_STRENGTH,
      BLOOM_RADIUS,
      BLOOM_THRESHOLD
    )
    this.composer.addPass(this.bloomPass)
  }

  sampleKeyframes(keyframes, progress) {
    let start = keyframes[0]
    let end = keyframes[keyframes.length - 1]
    for (let index = 0; index < keyframes.length - 1; index++) {
      if (progress >= keyframes[index].p && progress <= keyframes[index + 1].p) {
        start = keyframes[index]
        end = keyframes[index + 1]
        break
      }
    }
    const span = Math.max(1e-4, end.p - start.p)
    const amount = smoothstep(clamp01((progress - start.p) / span))
    this.tmpVec.set(
      THREE.MathUtils.lerp(start.pos[0], end.pos[0], amount),
      THREE.MathUtils.lerp(start.pos[1], end.pos[1], amount),
      THREE.MathUtils.lerp(start.pos[2], end.pos[2], amount)
    )
    this.tmpLook.set(
      THREE.MathUtils.lerp(start.look[0], end.look[0], amount),
      THREE.MathUtils.lerp(start.look[1], end.look[1], amount),
      THREE.MathUtils.lerp(start.look[2], end.look[2], amount)
    )
    return THREE.MathUtils.lerp(start.roll, end.roll, amount)
  }

  pickChartForRank(rank) {
    this.chartVariantTick++
    if (rank >= 7) return [1, 6][this.chartVariantTick % 2]
    if (rank >= 4) return [3, 7][this.chartVariantTick % 2]
    if (rank === 3) return 0
    if (rank === 2) return 2
    return 4
  }

  hideSceneGroups() {
    this.chartGroups.forEach((group) => {
      group.visible = false
    })
    this.satGroups.forEach((group) => {
      group.visible = false
    })
    this.raceWorld.raceRoot.visible = false
    this.board.hide()
  }

  startChartPhase(item) {
    const rank = this.raceWorld.getPlayerRank()
    const group = this.chartGroups[item.moon ? MOON_CHART_INDEX : this.pickChartForRank(rank)]
    resetScene(group)
    group.visible = true
    this.activeChart = group
    this.satGroups.forEach((satellite) => {
      resetScene(satellite)
      satellite.visible = true
    })
    const cfg = group.userData.cfg
    paintLabel(group.userData.labelCanvas, cfg.title, `P${rank} · ${cfg.sub}`)
    group.userData.labelTexture.needsUpdate = true
    this.currentAccent = group.userData.accent
    this.currentNeon = group.userData.neon
  }

  startRacePhase(item) {
    this.activeChart = null
    this.currentAccent = GREEN
    this.currentNeon = GREEN_LIGHT
    this.raceWorld.startRace(item)
  }

  applyAccentColors() {
    this.keyLight.color.setHex(this.currentAccent)
    this.accentLight.color.setHex(this.currentAccent)
    this.flashLight.color.setHex(this.currentAccent)
    if (this.gridFloor?.material) this.gridFloor.material.color.setHex(this.currentAccent)
  }

  switchTo(index) {
    this.deckIdx = index
    this.sceneTime = 0
    const item = DECK[this.deckIdx]
    this.camSmoothInit = false
    this.raceWorld.winnerT = -1
    this.raceWorld.prevFinishU = null
    if (this.raceWorld.winnerBillboard) this.raceWorld.winnerBillboard.visible = false
    if (index === 0) this.raceWorld.resetRace()
    this.hideSceneGroups()
    if (item.type === 'chart') this.startChartPhase(item)
    else this.startRacePhase(item)
    this.applyAccentColors()
    this.effects.flash = 1
    this.effects.burst = 1
    this.dir = this.deckIdx % 2 === 0 ? 1 : -1
  }

  updateChartPhase(item) {
    updateChart(this.activeChart, this.sceneTime, item.dur, this.dir)
    this.satGroups.forEach((satellite) => {
      updateChart(satellite, this.sceneTime, item.dur, this.dir)
    })
  }

  updateDeck(dt) {
    this.sceneTime += dt
    let item = DECK[this.deckIdx]
    if (this.sceneTime >= item.dur) {
      this.switchTo((this.deckIdx + 1) % DECK.length)
      item = DECK[this.deckIdx]
    }
    if (item.type === 'chart') {
      this.updateChartPhase(item)
    } else if (item.type === 'leaderboard' || item.type === 'podium') {
      this.raceWorld.updateBoard(dt, item.type === 'podium')
    }
  }

  updateChartCamera(item) {
    const group = this.activeChart
    const remain = item.dur - this.sceneTime
    const exit = remain < 0.2 ? 1 - remain / 0.2 : 0
    const progress = clamp01(this.sceneTime / (item.dur - 0.25))
    let roll = this.sampleKeyframes(group.userData.cfg.kf, progress)
    this.camera.position.copy(this.tmpVec)
    this.camera.position.x += Math.sin(this.elapsed * 1.6) * 0.18
    this.camera.position.y += Math.sin(this.elapsed * 2.1) * 0.22
    this.camera.position.lerp(CENTER_15, exit * 0.36)
    this.camera.position.lerp(
      CENTER_16,
      (1 - easeOutCubic(clamp01(this.sceneTime / 0.24))) * 0.7
    )
    roll += Math.sin(this.elapsed * 1.3) * 0.012 + exit * 0.1 * this.dir
    return roll
  }

  updateRaceCamera(item, dt) {
    const roll = this.raceWorld.raceCamera(
      this.camera,
      item.variant,
      this.sceneTime,
      item.dur,
      this.elapsed
    )
    if (!this.camSmoothInit) {
      this.camSmoothPos.copy(this.camera.position)
      this.camSmoothLook.copy(this.raceWorld.lookTarget)
      this.camSmoothInit = true
    } else {
      this.camSmoothPos.lerp(this.camera.position, 1 - Math.exp(-dt * 6))
      this.camSmoothLook.lerp(this.raceWorld.lookTarget, 1 - Math.exp(-dt * 8))
    }
    this.camera.position.copy(this.camSmoothPos)
    this.tmpLook.copy(this.camSmoothLook)
    return roll + Math.sin(this.elapsed * 1.3) * 0.01
  }

  updateLeaderboardCamera(item) {
    const roll = this.raceWorld.leaderboardCamera(
      this.camera,
      this.sceneTime,
      item.dur,
      this.elapsed
    )
    this.tmpLook.copy(this.raceWorld.lookTarget)
    return roll
  }

  updateCamera(item, dt) {
    if (item.type === 'chart') return this.updateChartCamera(item)
    if (item.type === 'race') return this.updateRaceCamera(item, dt)
    return this.updateLeaderboardCamera(item)
  }

  updateLights() {
    this.keyLight.position.x = KEY_LIGHT_X + Math.sin(this.elapsed * 0.5) * 8
    this.keyLight.position.z = KEY_LIGHT_Z + Math.cos(this.elapsed * 0.4) * 6
    this.accentLight.position.x = ACCENT_LIGHT_X + Math.cos(this.elapsed * 0.45) * 8
    this.accentLight.position.z = ACCENT_LIGHT_Z + Math.sin(this.elapsed * 0.5) * 6
    this.flashLight.intensity = this.effects.flash * FLASH_INTENSITY
    if (this.bloomPass) this.bloomPass.strength = 0.82 + this.effects.flash * 0.55
  }

  renderFrame(dt) {
    this.elapsed += dt
    this.updateDeck(dt)
    const item = DECK[this.deckIdx]
    this.raceWorld.update(dt, this.sceneTime, item, this.currentNeon)
    this.effects.flash = Math.max(0, this.effects.flash - dt * FLASH_DECAY)
    this.effects.burst = Math.max(0, this.effects.burst - dt * BURST_DECAY)
    const roll = this.updateCamera(item, dt)
    this.camera.up.set(Math.sin(roll), Math.cos(roll), 0)
    this.camera.lookAt(this.tmpLook)
    this.raceWorld.updateWinnerBillboard(this.camera)
    updateParticleField(
      this.particles,
      dt,
      this.elapsed,
      this.effects.burst,
      !this.raceWorld.raceRoot.visible
    )
    this.updateLights()
    if (this.composer) this.composer.render()
    else this.renderer.render(this.scene, this.camera)
  }

  startLoop() {
    if (this.reducedMotion) {
      this.renderFrame(0.016)
      return
    }
    let lastFrame = 0
    const animate = (now = 0) => {
      this.rafId = requestAnimationFrame(animate)
      if (this.lowPower) {
        if (now - lastFrame < LOW_POWER_FRAME_MS) return
        lastFrame = now
      }
      this.renderFrame(Math.min(this.clock.getDelta(), RENDER_DELTA_LIMIT))
    }
    this.rafId = requestAnimationFrame(animate)
  }

  handleResize = () => {
    if (!this.camera || !this.renderer) return
    const width = window.innerWidth
    const height = window.innerHeight
    this.camera.aspect = width / height
    this.camera.updateProjectionMatrix()
    this.renderer.setSize(width, height)
    if (this.composer) this.composer.setSize(width, height)
    if (this.reducedMotion) this.renderFrame(0)
  }

  cleanup() {
    if (this.disposed) return
    this.disposed = true
    if (this.rafId) cancelAnimationFrame(this.rafId)
    window.removeEventListener('resize', this.handleResize)
    if (this.renderer?.domElement && this.onContextLost) {
      this.renderer.domElement.removeEventListener('webglcontextlost', this.onContextLost)
    }
    this.scene?.traverse((object) => {
      if (object.geometry) object.geometry.dispose()
      if (object.material) {
        if (Array.isArray(object.material)) object.material.forEach((material) => material.dispose())
        else object.material.dispose()
      }
    })
    this.composer?.dispose?.()
    this.renderer?.dispose()
    this.renderer?.forceContextLoss?.()
    this.renderer?.domElement?.remove()
    this.renderer = null
    this.composer = null
    this.bloomPass = null
    this.scene = null
    this.camera = null
    this.clock = null
    this.particles = null
  }
}
