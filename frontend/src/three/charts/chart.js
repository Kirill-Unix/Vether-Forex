import * as THREE from 'three'
import { mulberry32 } from '../helpers'
import {
  ACCENT,
  BASE_PRICE,
  CENTER_Y,
  CHART_CANDLE_COUNT,
  CHART_CANDLE_SPACING,
  CHART_HIGH_LOW_SCALE,
  CHART_RANDOM_SEED,
  DISPLAY_RANGE,
  FLOOR_Y,
  GREEN,
  MA_PERIOD,
  RED,
} from './config'

const CANDLE_WICK_SIZE = 0.07
const CANDLE_BODY_WIDTH = 0.72
const CANDLE_BODY_DEPTH = 0.16
const MIN_CANDLE_BODY = 0.12
const VOLUME_BASE = 0.35
const VOLUME_FACTOR = 1.4
const VOLUME_RANDOM = 0.9

const generateCandles = (random, count) => {
  const candles = []
  let previousClose = 0
  for (let index = 0; index < count; index++) {
    const trend = 0.32 * Math.sin(index / 8.5) + 0.14 + 0.1 * Math.sin(index / 3.1)
    let delta = (random() - 0.5) * 1.0 + trend
    if (Math.abs(delta) < 0.14) delta = delta >= 0 ? 0.14 : -0.14
    const open = previousClose
    const close = open + delta
    const high = Math.max(open, close) + 0.18 + random() * 0.75
    const low = Math.min(open, close) - 0.18 - random() * 0.75
    candles.push({ open, close, high, low })
    previousClose = close
  }
  return candles
}

const getExtrema = (candles) => ({
  min: Math.min(...candles.map((candle) => candle.low)),
  max: Math.max(...candles.map((candle) => candle.high)),
})

const createMaterials = () => ({
  greenMat: new THREE.MeshStandardMaterial({
    color: GREEN,
    emissive: GREEN,
    emissiveIntensity: 1.25,
    roughness: 0.35,
    metalness: 0.25,
  }),
  redMat: new THREE.MeshStandardMaterial({
    color: RED,
    emissive: RED,
    emissiveIntensity: 1.25,
    roughness: 0.35,
    metalness: 0.25,
  }),
  greenDim: new THREE.MeshBasicMaterial({
    color: GREEN,
    transparent: true,
    opacity: 0.09,
    depthWrite: false,
  }),
  redDim: new THREE.MeshBasicMaterial({
    color: RED,
    transparent: true,
    opacity: 0.09,
    depthWrite: false,
  }),
})

const addCandleSeries = (group, reflection, candles, spacing, mapY, materials) => {
  const wickGeometry = new THREE.BoxGeometry(CANDLE_WICK_SIZE, 1, CANDLE_WICK_SIZE)
  const bodyGeometry = new THREE.BoxGeometry(CANDLE_BODY_WIDTH, 1, CANDLE_BODY_DEPTH)
  const centerOffset = (CHART_CANDLE_COUNT - 1) / 2
  candles.forEach((candle, index) => {
    const x = (index - centerOffset) * spacing
    const isUp = candle.close >= candle.open
    const wickHeight = Math.max(mapY(candle.high) - mapY(candle.low), 0.05)
    const bodyHeight = Math.max(Math.abs(mapY(candle.close) - mapY(candle.open)), MIN_CANDLE_BODY)
    const yWick = (mapY(candle.high) + mapY(candle.low)) / 2
    const yBody = (mapY(candle.open) + mapY(candle.close)) / 2

    const wick = new THREE.Mesh(wickGeometry, isUp ? materials.greenMat : materials.redMat)
    wick.position.set(x, yWick, 0)
    wick.scale.y = wickHeight
    group.add(wick)
    const body = new THREE.Mesh(bodyGeometry, isUp ? materials.greenMat : materials.redMat)
    body.position.set(x, yBody, 0)
    body.scale.y = bodyHeight
    group.add(body)

    const dimMaterial = isUp ? materials.greenDim : materials.redDim
    const reflectedWick = new THREE.Mesh(wickGeometry, dimMaterial)
    reflectedWick.position.set(x, yWick, 0)
    reflectedWick.scale.y = wickHeight
    reflection.add(reflectedWick)
    const reflectedBody = new THREE.Mesh(bodyGeometry, dimMaterial)
    reflectedBody.position.set(x, yBody, 0)
    reflectedBody.scale.y = bodyHeight
    reflection.add(reflectedBody)
  })
}

const buildMaPoints = (candles, spacing, mapY) => {
  const points = []
  let lastAverage = 0
  const centerOffset = (CHART_CANDLE_COUNT - 1) / 2
  for (let index = 0; index < CHART_CANDLE_COUNT; index++) {
    const from = Math.max(0, index - MA_PERIOD + 1)
    let sum = 0
    for (let cursor = from; cursor <= index; cursor++) sum += candles[cursor].close
    const average = sum / (index - from + 1)
    lastAverage = average
    points.push(
      new THREE.Vector3((index - centerOffset) * spacing, mapY(average), 0.22)
    )
  }
  return { points, lastAverage }
}

const addMovingAverage = (group, candles, spacing, mapY, maLast) => {
  const { points, lastAverage } = buildMaPoints(candles, spacing, mapY)
  maLast.value = lastAverage
  const curve = new THREE.CatmullRomCurve3(points, false, 'catmullrom', 0.5)
  group.add(
    new THREE.Mesh(
      new THREE.TubeGeometry(curve, 400, 0.075, 6, false),
      new THREE.MeshStandardMaterial({
        color: ACCENT,
        emissive: ACCENT,
        emissiveIntensity: 1.9,
        roughness: 0.25,
        metalness: 0.1,
      })
    )
  )
  group.add(
    new THREE.Mesh(
      new THREE.TubeGeometry(curve, 220, 0.26, 6, false),
      new THREE.MeshBasicMaterial({
        color: ACCENT,
        transparent: true,
        opacity: 0.14,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      })
    )
  )
  const reflection = new THREE.Mesh(
    new THREE.TubeGeometry(curve, 180, 0.075, 5, false),
    new THREE.MeshBasicMaterial({
      color: ACCENT,
      transparent: true,
      opacity: 0.12,
      depthWrite: false,
    })
  )
  reflection.scale.y = -1
  reflection.position.y = FLOOR_Y * 2
  group.add(reflection)
}

const addVolumeBars = (group, candles, spacing, random) => {
  const geometry = new THREE.BoxGeometry(0.66, 1, 0.5)
  const green = new THREE.MeshStandardMaterial({
    color: GREEN,
    emissive: GREEN,
    emissiveIntensity: 0.45,
    transparent: true,
    opacity: 0.55,
    roughness: 0.5,
  })
  const red = new THREE.MeshStandardMaterial({
    color: RED,
    emissive: RED,
    emissiveIntensity: 0.45,
    transparent: true,
    opacity: 0.55,
    roughness: 0.5,
  })
  const centerOffset = (CHART_CANDLE_COUNT - 1) / 2
  candles.forEach((candle, index) => {
    const height = VOLUME_BASE + Math.abs(candle.close - candle.open) * VOLUME_FACTOR + random() * VOLUME_RANDOM
    const volume = new THREE.Mesh(geometry, candle.close >= candle.open ? green : red)
    volume.position.set((index - centerOffset) * spacing, FLOOR_Y + height / 2, 2.4)
    volume.scale.y = height
    group.add(volume)
  })
}

const addFloorAndGrids = (group) => {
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
}

const findExtremeIndexes = (candles) => {
  let buyIndex = 0
  let sellIndex = 0
  for (let index = 1; index < candles.length; index++) {
    if (candles[index].close < candles[buyIndex].close) buyIndex = index
    if (candles[index].close > candles[sellIndex].close) sellIndex = index
  }
  return { buyIndex, sellIndex }
}

const createChartScales = (candles) => {
  const { min, max } = getExtrema(candles)
  const scaleY = CHART_HIGH_LOW_SCALE / (max - min)
  const mid = (max + min) / 2
  const mapY = (value) => (value - mid) * scaleY + CENTER_Y
  const priceScale = DISPLAY_RANGE / (max - min)
  const priceAt = (value) => BASE_PRICE + (value - mid) * priceScale
  const priceAtY = (y) => priceAt((y - CENTER_Y) / scaleY + mid)
  return { mapY, priceAt, priceAtY, yTop: mapY(max), yBottom: mapY(min) }
}

const buildChartMeta = ({
  group,
  candles,
  count,
  spacing,
  totalWidth,
  scales,
  maLastValue,
  extremeIndexes,
}) => {
  const last = candles[count - 1]
  return {
    group,
    mapY: scales.mapY,
    priceAt: scales.priceAt,
    priceAtY: scales.priceAtY,
    count,
    spacing,
    totalWidth,
    half: totalWidth / 2,
    yTop: scales.yTop,
    yBottom: scales.yBottom,
    lastY: scales.mapY(last.close),
    lastUp: last.close >= last.open,
    lastPrice: scales.priceAt(last.close),
    maLastY: scales.mapY(maLastValue),
    buyIdx: extremeIndexes.buyIndex,
    sellIdx: extremeIndexes.sellIndex,
    candles,
  }
}

export const buildChart = () => {
  const group = new THREE.Group()
  const random = mulberry32(CHART_RANDOM_SEED)
  const count = CHART_CANDLE_COUNT
  const spacing = CHART_CANDLE_SPACING
  const totalWidth = (count - 1) * spacing
  const candles = generateCandles(random, count)
  const scales = createChartScales(candles)

  const materials = createMaterials()
  const reflection = new THREE.Group()
  addCandleSeries(group, reflection, candles, spacing, scales.mapY, materials)
  reflection.scale.y = -1
  reflection.position.y = FLOOR_Y * 2
  group.add(reflection)

  const maLast = { value: 0 }
  addMovingAverage(group, candles, spacing, scales.mapY, maLast)
  addVolumeBars(group, candles, spacing, random)
  addFloorAndGrids(group)
  const extremeIndexes = findExtremeIndexes(candles)
  return buildChartMeta({
    group,
    candles,
    count,
    spacing,
    totalWidth,
    scales,
    maLastValue: maLast.value,
    extremeIndexes,
  })
}
