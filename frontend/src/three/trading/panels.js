import * as THREE from 'three'
import { clamp01, easeOutBack, easeOutCubic } from '../helpers'
import {
  CANDLE_COUNT,
  CANDLE_DELAY_START,
  CANDLE_DELAY_STEP,
  CANDLE_SPACING,
  CHART_PANEL_HEIGHT,
  CHART_PANEL_WIDTH,
  GREEN,
  GREEN_LIGHT,
  RED,
} from './config'
import { createCandleData, makeCloudTexture, makeGridTexture, paintLabel } from './textures'

const DEFAULT_EMISSIVE_INTENSITY = 1.5
const SCAN_SPEED = 18
const SCAN_OPACITY_SPEED = 22

const addPanelBackdrop = (group, cfg, width, height) => {
  const gridTexture = makeGridTexture()
  const planeGeometry = new THREE.PlaneGeometry(width, height)
  const plane = new THREE.Mesh(
    planeGeometry,
    new THREE.MeshBasicMaterial({
      map: gridTexture,
      transparent: true,
      opacity: 0.96,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  )
  group.add(plane)

  group.add(
    new THREE.LineSegments(
      new THREE.EdgesGeometry(planeGeometry),
      new THREE.LineBasicMaterial({ color: cfg.accent, transparent: true, opacity: 0.85 })
    )
  )
  const innerEdges = new THREE.LineSegments(
    new THREE.EdgesGeometry(new THREE.PlaneGeometry(width - 1.2, height - 1.2)),
    new THREE.LineBasicMaterial({ color: cfg.accent, transparent: true, opacity: 0.18 })
  )
  innerEdges.position.z = 0.01
  group.add(innerEdges)
}

const createCandleMaterials = () => ({
  greenMat: new THREE.MeshStandardMaterial({
    color: GREEN,
    emissive: GREEN,
    emissiveIntensity: DEFAULT_EMISSIVE_INTENSITY,
    roughness: 0.35,
    metalness: 0.25,
  }),
  redMat: new THREE.MeshStandardMaterial({
    color: RED,
    emissive: RED,
    emissiveIntensity: DEFAULT_EMISSIVE_INTENSITY,
    roughness: 0.35,
    metalness: 0.25,
  }),
})

const addCandles = (group, candlesData, count, spacing, greenMat, redMat) => {
  const unitBox = new THREE.BoxGeometry(1, 1, 1)
  const animated = []
  candlesData.forEach((candle, index) => {
    const x = (index - (count - 1) / 2) * spacing
    const material = candle.bullish ? greenMat : redMat
    const delay = CANDLE_DELAY_START + index * CANDLE_DELAY_STEP

    const wick = new THREE.Mesh(unitBox, material)
    wick.position.set(x, (candle.high + candle.low) / 2, 0.04)
    wick.scale.set(0, 0, 0)
    group.add(wick)
    animated.push({ mesh: wick, sx: 0.07, sy: candle.high - candle.low, sz: 0.07, delay })

    const body = new THREE.Mesh(unitBox, material)
    body.position.set(x, (candle.open + candle.close) / 2, 0.12)
    body.scale.set(0, 0, 0)
    group.add(body)
    animated.push({ mesh: body, sx: 0.8, sy: candle.body, sz: 0.14, delay: delay + 0.03 })
  })
  return animated
}

const createPriceLine = (group, candlesData, count, spacing, neonColor, lastCandle) => {
  const closePoints = candlesData.map(
    (candle, index) =>
      new THREE.Vector3((index - (count - 1) / 2) * spacing, candle.close, 0.35)
  )
  const curve = new THREE.CatmullRomCurve3(closePoints)
  const tubeGeo = new THREE.TubeGeometry(curve, 220, 0.075, 6, false)
  const tubeMat = new THREE.MeshStandardMaterial({
    color: neonColor,
    emissive: neonColor,
    emissiveIntensity: 2.6,
    roughness: 0.2,
    metalness: 0.1,
  })
  group.add(new THREE.Mesh(tubeGeo, tubeMat))
  const totalIndices = tubeGeo.index ? tubeGeo.index.count : 0
  tubeGeo.setDrawRange(0, 0)

  const dotMat = new THREE.MeshStandardMaterial({
    color: neonColor,
    emissive: neonColor,
    emissiveIntensity: 4,
  })
  const dot = new THREE.Mesh(new THREE.SphereGeometry(0.28, 16, 16), dotMat)
  dot.position.set(((count - 1) - (count - 1) / 2) * spacing, lastCandle.close, 0.38)
  dot.visible = false
  group.add(dot)
  return { tubeGeo, tubeMat, totalIndices, dot, dotMat }
}

const createPanelLabel = (group, cfg, height) => {
  const labelCanvas = document.createElement('canvas')
  labelCanvas.width = 2048
  labelCanvas.height = 400
  paintLabel(labelCanvas, cfg.title, cfg.sub)
  const labelTexture = new THREE.CanvasTexture(labelCanvas)
  labelTexture.colorSpace = THREE.SRGBColorSpace
  labelTexture.anisotropy = 8
  const label = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: labelTexture,
      transparent: true,
      depthWrite: false,
    })
  )
  label.scale.set(24, 4.7, 1)
  label.position.set(-14.5, height / 2 - 4.4, 0.6)
  group.add(label)
  return { labelCanvas, labelTexture }
}

const createScanBar = (group, neon, height) => {
  const scanMat = new THREE.MeshBasicMaterial({
    color: neon,
    transparent: true,
    opacity: 0.85,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  })
  const scanBar = new THREE.Mesh(new THREE.BoxGeometry(0.14, height - 3, 0.28), scanMat)
  scanBar.position.set(-26, 0, 0.55)
  scanBar.visible = false
  group.add(scanBar)

  const scanGlow = new THREE.Mesh(
    new THREE.PlaneGeometry(2.6, height - 3),
    new THREE.MeshBasicMaterial({
      color: neon,
      transparent: true,
      opacity: 0.15,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    })
  )
  scanGlow.position.z = 0.5
  scanGlow.visible = false
  group.add(scanGlow)
  return { scanBar, scanGlow, scanMat }
}

const EMPTY_MOON = {
  moonCurve: null,
  moonTubeGeo: null,
  moonTubeMat: null,
  moonTotal: 0,
  moonTip: null,
  clouds: [],
}

const createMoonTube = (group, lastX, lastY) => {
  const points = [
    new THREE.Vector3(lastX, lastY, 0.35),
    new THREE.Vector3(lastX + 2, lastY + 6, 0.35),
    new THREE.Vector3(lastX - 1, lastY + 12, 0.35),
    new THREE.Vector3(lastX + 4, lastY + 19, 0.35),
    new THREE.Vector3(lastX + 11, lastY + 27, 0.35),
    new THREE.Vector3(lastX + 19, lastY + 36, 0.35),
    new THREE.Vector3(lastX + 28, lastY + 45, 0.35),
  ]
  const moonCurve = new THREE.CatmullRomCurve3(points)
  const moonTubeGeo = new THREE.TubeGeometry(moonCurve, 140, 0.11, 6, false)
  const moonTotal = moonTubeGeo.index ? moonTubeGeo.index.count : 0
  moonTubeGeo.setDrawRange(0, 0)
  const moonTubeMat = new THREE.MeshStandardMaterial({
    color: GREEN_LIGHT,
    emissive: GREEN_LIGHT,
    emissiveIntensity: 3.2,
    roughness: 0.2,
    metalness: 0.1,
  })
  group.add(new THREE.Mesh(moonTubeGeo, moonTubeMat))
  const moonTip = new THREE.Mesh(
    new THREE.SphereGeometry(0.34, 14, 12),
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: GREEN_LIGHT,
      emissiveIntensity: 4,
    })
  )
  moonTip.visible = false
  group.add(moonTip)
  return { moonCurve, moonTubeGeo, moonTubeMat, moonTotal, moonTip }
}

const createMoonClouds = (group) => {
  const cloudTexture = makeCloudTexture()
  const clouds = []
  for (let index = 0; index < 16; index++) {
    const sprite = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: cloudTexture,
        transparent: true,
        opacity: 0.3 + Math.random() * 0.2,
        depthWrite: false,
      })
    )
    const baseX = -4 + Math.random() * 42
    const y = 10 + Math.random() * 38
    sprite.position.set(baseX, y, 1.4)
    const size = 10 + Math.random() * 10
    sprite.scale.set(size * 1.5, size, 1)
    sprite.userData = {
      baseX,
      speed: 0.3 + Math.random() * 0.5,
      phase: Math.random() * Math.PI * 2,
    }
    group.add(sprite)
    clouds.push(sprite)
  }
  return clouds
}

const createMoonExtension = (group, lastCandle, count, spacing) => {
  const lastX = (count - 1 - (count - 1) / 2) * spacing
  const tube = createMoonTube(group, lastX, lastCandle.close)
  return { ...tube, clouds: createMoonClouds(group) }
}

export const buildScenePanel = (cfg) => {
  const group = new THREE.Group()
  const width = CHART_PANEL_WIDTH
  const height = CHART_PANEL_HEIGHT
  const count = CANDLE_COUNT
  const spacing = CANDLE_SPACING

  addPanelBackdrop(group, cfg, width, height)
  const candlesData = createCandleData(count, cfg.bias, cfg.seed)
  const { greenMat, redMat } = createCandleMaterials()
  const candles = addCandles(group, candlesData, count, spacing, greenMat, redMat)
  const lastCandle = candlesData[candlesData.length - 1]
  const price = createPriceLine(group, candlesData, count, spacing, cfg.neon, lastCandle)
  const label = createPanelLabel(group, cfg, height)
  const scan = createScanBar(group, cfg.neon, height)
  const moon = cfg.moon
    ? createMoonExtension(group, lastCandle, count, spacing)
    : EMPTY_MOON

  group.userData = {
    cfg,
    candles,
    ...price,
    ...scan,
    ...label,
    ...moon,
    greenMat,
    redMat,
    lastDelay: CANDLE_DELAY_START + (count - 1) * CANDLE_DELAY_STEP,
    accent: cfg.accent,
    neon: cfg.neon,
  }
  return group
}

export const resetScene = (group) => {
  const data = group.userData
  data.candles.forEach((candle) => candle.mesh.scale.set(0, 0, 0))
  data.tubeGeo.setDrawRange(0, 0)
  data.dot.visible = false
  data.dot.scale.setScalar(1)
  data.scanBar.visible = false
  data.scanGlow.visible = false
  data.greenMat.emissiveIntensity = DEFAULT_EMISSIVE_INTENSITY
  data.redMat.emissiveIntensity = DEFAULT_EMISSIVE_INTENSITY
  if (data.moonTubeGeo) {
    data.moonTubeGeo.setDrawRange(0, 0)
    data.moonTip.visible = false
  }
  group.scale.setScalar((data.baseScale || 1) * 0.94)
  group.rotation.set(0, data.baseRotY || 0, 0)
  if (data.basePos) group.position.copy(data.basePos)
  else group.position.set(0, 0, 0)
}

const updateCandles = (candles, sceneTime) => {
  candles.forEach((candle) => {
    const progress = clamp01((sceneTime - candle.delay) / 0.26)
    if (progress <= 0) {
      candle.mesh.scale.set(0, 0, 0)
      return
    }
    const scale = easeOutCubic(progress)
    const scaleY = easeOutBack(progress)
    candle.mesh.scale.set(
      candle.sx * scale,
      candle.sy * Math.max(scaleY, 0.0001),
      candle.sz * scale
    )
  })
}

const updatePriceLine = (data, sceneTime, growEnd) => {
  const growStart = 0.16
  const progress = clamp01((sceneTime - growStart) / Math.max(0.1, growEnd - growStart))
  data.tubeGeo.setDrawRange(0, Math.floor((progress * data.totalIndices) / 3) * 3)
  data.dot.visible = progress > 0.995
  if (!data.dot.visible) return
  data.dot.scale.setScalar(1 + Math.sin(sceneTime * 9) * 0.22)
  data.dotMat.emissiveIntensity = 3.6 + Math.sin(sceneTime * 9) * 1.6
}

const updateScanBar = (data, sceneTime, growEnd) => {
  const progress = clamp01((sceneTime - 0.08) / Math.max(0.1, growEnd - 0.08))
  const isVisible = progress > 0.001 && progress < 1
  data.scanBar.visible = isVisible
  data.scanGlow.visible = isVisible
  if (!isVisible) return
  const x = -26 + progress * 52
  data.scanBar.position.x = x
  data.scanGlow.position.x = x
  data.scanMat.opacity = 0.7 + Math.sin(sceneTime * SCAN_OPACITY_SPEED) * 0.2
}

const updateMoon = (data, sceneTime) => {
  if (!data.moonCurve) return
  const progress = clamp01((sceneTime - 1.9) / 2.4)
  data.moonTubeGeo.setDrawRange(
    0,
    Math.floor((progress * data.moonTotal) / 3) * 3
  )
  data.moonTip.visible = progress > 0.01
  if (data.moonTip.visible) {
    const point = data.moonCurve.getPointAt(Math.min(0.999, progress))
    data.moonTip.position.copy(point)
    data.moonTip.scale.setScalar(1 + Math.sin(sceneTime * 16) * 0.25)
  }
  data.moonTubeMat.emissiveIntensity = 3 + Math.sin(sceneTime * 10) * 0.9
  data.clouds.forEach((cloud) => {
    cloud.position.x =
      cloud.userData.baseX +
      Math.sin(sceneTime * cloud.userData.speed + cloud.userData.phase) * 1.6
  })
}

export const updateChart = (group, sceneTime, duration, direction) => {
  const data = group.userData
  const baseScale = data.baseScale || 1
  const baseY = data.basePos ? data.basePos.y : 0
  const baseRotY = data.baseRotY || 0
  const enter = easeOutCubic(clamp01(sceneTime / 0.24))
  const remain = duration - sceneTime
  const exit = remain < 0.2 ? 1 - remain / 0.2 : 0

  group.scale.setScalar((0.94 + 0.06 * enter - exit * 0.1) * baseScale)
  group.rotation.y = baseRotY + exit * 0.24 * direction
  group.rotation.x = Math.sin(sceneTime * 0.7) * 0.012
  group.position.y = baseY + Math.sin(sceneTime * 0.9) * 0.22

  updateCandles(data.candles, sceneTime)
  const growEnd = data.lastDelay + 0.32
  updatePriceLine(data, sceneTime, growEnd)
  data.tubeMat.emissiveIntensity = 2.2 + Math.sin(sceneTime * 2.6) * 0.7
  const pulse =
    sceneTime < growEnd
      ? DEFAULT_EMISSIVE_INTENSITY + Math.sin(sceneTime * SCAN_SPEED) * 0.55
      : DEFAULT_EMISSIVE_INTENSITY
  data.greenMat.emissiveIntensity = pulse
  data.redMat.emissiveIntensity = pulse
  updateScanBar(data, sceneTime, growEnd)
  updateMoon(data, sceneTime)
}
