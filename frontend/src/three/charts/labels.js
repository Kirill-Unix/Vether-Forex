import * as THREE from 'three'
import { createCanvasTexture, disposeObject, roundedRectPath } from '../helpers'
import {
  ACCENT,
  CHART_COLORS,
  CHART_PRICE_DECIMALS,
  FLOOR_Y,
  GREEN,
  RED,
} from './config'

const AXIS_TICKS = 6
const AXIS_GAP = 2.2
const TIME_LABELS = ['09:00', '10:00', '11:00', '12:00', '13:00', '14:00', '15:00']
const VERTICAL_GRID_STEP = 6
const TRADE_PILL_WIDTH = 380
const TRADE_PILL_HEIGHT = 100
const MONO = CHART_COLORS.monoFont
const SANS = CHART_COLORS.sansFont

const makeSprite = (width, height, worldHeight, draw, options = {}) => {
  const {
    opacity = 1,
    anchor = 'center',
    depthTest = true,
    renderOrder = 0,
  } = options
  const { texture } = createCanvasTexture(width, height, draw, 4)
  const material = new THREE.SpriteMaterial({
    map: texture,
    transparent: true,
    depthWrite: false,
    depthTest,
    toneMapped: false,
    opacity,
  })
  const sprite = new THREE.Sprite(material)
  sprite.scale.set((width / height) * worldHeight, worldHeight, 1)
  if (anchor === 'left') sprite.center.set(0, 0.5)
  if (anchor === 'right') sprite.center.set(1, 0.5)
  sprite.renderOrder = renderOrder
  return sprite
}

const drawHeaderTitle = (ctx, titleWidth) => {
  const badgeX = 12 + titleWidth + 28
  ctx.fillStyle = 'rgba(162,155,254,0.18)'
  ctx.strokeStyle = 'rgba(162,155,254,0.65)'
  ctx.lineWidth = 3
  roundedRectPath(ctx, badgeX, 46, 108, 70, 18)
  ctx.fill()
  ctx.stroke()
  ctx.font = `700 44px ${MONO}`
  ctx.fillStyle = CHART_COLORS.accentText
  ctx.textAlign = 'center'
  ctx.fillText('H1', badgeX + 54, 96)
  ctx.textAlign = 'left'
}

const drawHeaderPrice = (ctx, meta, color) => {
  const price = meta.lastPrice.toFixed(CHART_PRICE_DECIMALS)
  const firstPrice = meta.priceAt(meta.candles[0].open)
  const change = Math.abs(((meta.lastPrice - firstPrice) / firstPrice) * 100).toFixed(2)
  ctx.save()
  ctx.shadowColor = color
  ctx.shadowBlur = 22
  ctx.font = `700 96px ${MONO}`
  ctx.fillStyle = color
  ctx.fillText(price, 14, 314)
  const priceWidth = ctx.measureText(price).width
  ctx.restore()
  ctx.font = `700 50px ${MONO}`
  ctx.fillStyle = color
  const direction = meta.lastUp ? '▲' : '▼'
  const sign = meta.lastUp ? '+' : '-'
  ctx.fillText(`${direction} ${sign}${change}%`, 14 + priceWidth + 44, 308)
}

const drawHeaderOhlc = (ctx, meta, price) => {
  const last = meta.candles[meta.candles.length - 1]
  const value = (raw) => meta.priceAt(raw).toFixed(CHART_PRICE_DECIMALS)
  ctx.font = `500 32px ${MONO}`
  ctx.fillStyle = '#7c88a6'
  ctx.fillText(
    `O ${value(last.open)}   H ${value(last.high)}   L ${value(last.low)}   C ${price}`,
    14,
    374
  )
}

const drawPairHeader = (meta) => (ctx, width, height) => {
  const color = meta.lastUp ? CHART_COLORS.greenText : CHART_COLORS.redText
  const price = meta.lastPrice.toFixed(CHART_PRICE_DECIMALS)
  ctx.clearRect(0, 0, width, height)
  ctx.font = `800 112px ${SANS}`
  ctx.fillStyle = CHART_COLORS.titleText
  ctx.textBaseline = 'alphabetic'
  ctx.fillText('EUR/USD', 12, 122)
  drawHeaderTitle(ctx, ctx.measureText('EUR/USD').width)
  ctx.font = `500 34px ${MONO}`
  ctx.fillStyle = CHART_COLORS.subtitleText
  ctx.fillText('EURO / US DOLLAR · SPOT · VETHER TERMINAL', 14, 188)
  drawHeaderPrice(ctx, meta, color)
  drawHeaderOhlc(ctx, meta, price)
}

const createAxisLabelSprite = (text) =>
  makeSprite(
    256,
    64,
    0.82,
    (ctx, width, height) => {
      ctx.clearRect(0, 0, width, height)
      ctx.font = `500 40px ${MONO}`
      ctx.fillStyle = CHART_COLORS.mutedText
      ctx.textBaseline = 'middle'
      ctx.fillText(text, 18, height / 2 + 2)
    },
    { anchor: 'left', opacity: 0.9, renderOrder: 6 }
  )

const addAxisGrid = (labelsGroup, meta) => {
  const lineMaterial = new THREE.MeshBasicMaterial({
    color: 0x2b3b5c,
    transparent: true,
    opacity: 0.55,
  })
  const axisX = meta.half + AXIS_GAP
  for (let tick = 0; tick < AXIS_TICKS; tick++) {
    const y = meta.yTop - (tick * (meta.yTop - meta.yBottom)) / (AXIS_TICKS - 1)
    const line = new THREE.Mesh(
      new THREE.BoxGeometry(meta.totalWidth + 1.2, 0.035, 0.035),
      lineMaterial
    )
    line.position.set(0, y, -0.6)
    labelsGroup.add(line)
    const label = createAxisLabelSprite(meta.priceAtY(y).toFixed(CHART_PRICE_DECIMALS))
    label.position.set(axisX, y, 0.3)
    labelsGroup.add(label)
  }
}

const addVerticalGridLines = (labelsGroup, meta) => {
  const material = new THREE.MeshBasicMaterial({
    color: 0x22314f,
    transparent: true,
    opacity: 0.4,
  })
  const height = meta.yTop - meta.yBottom + 1
  for (let index = VERTICAL_GRID_STEP; index < meta.count; index += VERTICAL_GRID_STEP) {
    const x = (index - (meta.count - 1) / 2) * meta.spacing
    const line = new THREE.Mesh(
      new THREE.BoxGeometry(0.035, height, 0.035),
      material
    )
    line.position.set(x, (meta.yTop + meta.yBottom) / 2, -0.65)
    labelsGroup.add(line)
  }
}

const addTimeLabels = (labelsGroup, meta) => {
  TIME_LABELS.forEach((text, index) => {
    const progress = index / (TIME_LABELS.length - 1)
    const sprite = makeSprite(
      200,
      64,
      0.72,
      (ctx, width, height) => {
        ctx.clearRect(0, 0, width, height)
        ctx.font = `500 38px ${MONO}`
        ctx.fillStyle = CHART_COLORS.dimText
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        ctx.fillText(text, width / 2, height / 2 + 2)
      },
      { opacity: 0.85, renderOrder: 6 }
    )
    sprite.position.set(-meta.half + progress * meta.totalWidth, FLOOR_Y + 0.75, 5)
    labelsGroup.add(sprite)
  })
}

const addFrame = (labelsGroup, meta) => {
  const material = new THREE.MeshStandardMaterial({
    color: ACCENT,
    emissive: ACCENT,
    emissiveIntensity: 1.2,
    transparent: true,
    opacity: 0.42,
  })
  const frameTop = meta.yTop + 2.2
  const frameBottom = FLOOR_Y + 0.2
  const frameLeft = -(meta.half + 0.9)
  const frameRight = meta.half + 0.9
  const bars = [
    [new THREE.BoxGeometry(frameRight - frameLeft + 0.08, 0.09, 0.09), (frameLeft + frameRight) / 2, frameTop],
    [new THREE.BoxGeometry(frameRight - frameLeft + 0.08, 0.09, 0.09), (frameLeft + frameRight) / 2, frameBottom],
    [new THREE.BoxGeometry(0.09, frameTop - frameBottom, 0.09), frameLeft, (frameTop + frameBottom) / 2],
    [new THREE.BoxGeometry(0.09, frameTop - frameBottom, 0.09), frameRight, (frameTop + frameBottom) / 2],
  ]
  bars.forEach(([geometry, x, y]) => {
    const bar = new THREE.Mesh(geometry, material)
    bar.position.set(x, y, -0.9)
    labelsGroup.add(bar)
  })
}

const addLastPriceLine = (labelsGroup, meta) => {
  const points = [
    new THREE.Vector3(-meta.half - 1.5, meta.lastY, 0.35),
    new THREE.Vector3(meta.half + 2.0, meta.lastY, 0.35),
  ]
  const line = new THREE.Line(
    new THREE.BufferGeometry().setFromPoints(points),
    new THREE.LineDashedMaterial({
      color: meta.lastUp ? GREEN : RED,
      dashSize: 0.42,
      gapSize: 0.3,
      transparent: true,
      opacity: 0.75,
    })
  )
  line.computeLineDistances()
  labelsGroup.add(line)
}

const addPriceTag = (labelsGroup, meta) => {
  const color = meta.lastUp ? CHART_COLORS.greenText : CHART_COLORS.redText
  const price = meta.lastPrice.toFixed(CHART_PRICE_DECIMALS)
  const tag = makeSprite(
    300,
    96,
    1.35,
    (ctx, width, height) => {
      ctx.clearRect(0, 0, width, height)
      ctx.save()
      ctx.shadowColor = color
      ctx.shadowBlur = 20
      ctx.fillStyle = color
      roundedRectPath(ctx, 6, 8, width - 12, height - 16, 20)
      ctx.fill()
      ctx.restore()
      ctx.font = `700 46px ${MONO}`
      ctx.fillStyle = '#04170f'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText(price, width / 2, height / 2 + 2)
    },
    { anchor: 'left', depthTest: false, renderOrder: 20 }
  )
  tag.position.set(meta.half + AXIS_GAP - 0.2, meta.lastY, 0.8)
  labelsGroup.add(tag)
}

const createTextLabel = (width, text, color, fontSize, xOffset, options) =>
  makeSprite(
    width,
    64,
    0.78,
    (ctx, canvasWidth, canvasHeight) => {
      ctx.clearRect(0, 0, canvasWidth, canvasHeight)
      ctx.font = `600 ${fontSize}px ${MONO}`
      ctx.fillStyle = color
      ctx.textBaseline = 'middle'
      ctx.fillText(text, xOffset, canvasHeight / 2 + 2)
    },
    options
  )

const addIndicatorLabels = (labelsGroup, meta) => {
  const maLabel = createTextLabel(240, 'MA 8', CHART_COLORS.accentText, 40, 10, {
    anchor: 'left',
    opacity: 0.95,
    renderOrder: 8,
  })
  maLabel.position.set(meta.half + AXIS_GAP, meta.maLastY, 0.5)
  labelsGroup.add(maLabel)

  const volLabel = createTextLabel(240, 'VOL', CHART_COLORS.mutedText, 38, 8, {
    anchor: 'left',
    opacity: 0.85,
    renderOrder: 8,
  })
  volLabel.position.set(-meta.half, FLOOR_Y + 3.4, 2.4)
  labelsGroup.add(volLabel)
}

const createTradePill = (text, color, glowRgb, arrow) =>
  makeSprite(
    TRADE_PILL_WIDTH,
    TRADE_PILL_HEIGHT,
    1.45,
    (ctx, width, height) => {
      ctx.clearRect(0, 0, width, height)
      ctx.fillStyle = `rgba(${glowRgb}, 0.16)`
      ctx.strokeStyle = color
      ctx.lineWidth = 4
      roundedRectPath(ctx, 8, 10, width - 16, height - 20, 26)
      ctx.fill()
      ctx.stroke()
      ctx.font = `700 44px ${MONO}`
      ctx.fillStyle = color
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText(`${arrow} ${text}`, width / 2, height / 2 + 2)
    },
    { opacity: 0.95, renderOrder: 12 }
  )

const addTradePills = (labelsGroup, meta) => {
  const buyCandle = meta.candles[meta.buyIdx]
  const buyX = (meta.buyIdx - (meta.count - 1) / 2) * meta.spacing
  const buyPill = createTradePill('BUY 0.10', '#35e0a1', '14,203,129', '▲')
  buyPill.position.set(buyX, meta.mapY(buyCandle.low) - 1.6, 0.55)
  labelsGroup.add(buyPill)

  const sellCandle = meta.candles[meta.sellIdx]
  const sellX = (meta.sellIdx - (meta.count - 1) / 2) * meta.spacing
  const sellPill = createTradePill('SELL 0.10', '#ff6b7d', '246,70,93', '▼')
  sellPill.position.set(sellX, meta.mapY(sellCandle.high) + 1.6, 0.55)
  labelsGroup.add(sellPill)
}

export const buildLabels = (scene, chart, meta, previous = {}) => {
  if (previous.labelsGroup) {
    chart.remove(previous.labelsGroup)
    disposeObject(previous.labelsGroup)
  }
  if (previous.headerSprite) {
    scene.remove(previous.headerSprite)
    disposeObject(previous.headerSprite)
  }

  const labelsGroup = new THREE.Group()
  addAxisGrid(labelsGroup, meta)
  addVerticalGridLines(labelsGroup, meta)
  addTimeLabels(labelsGroup, meta)
  addFrame(labelsGroup, meta)
  addLastPriceLine(labelsGroup, meta)
  addPriceTag(labelsGroup, meta)
  addIndicatorLabels(labelsGroup, meta)
  addTradePills(labelsGroup, meta)
  chart.add(labelsGroup)

  const headerSprite = makeSprite(1280, 400, 9.2, drawPairHeader(meta), {
    anchor: 'left',
    opacity: 1,
    renderOrder: 15,
  })
  headerSprite.position.set(-27, 21, 8)
  scene.add(headerSprite)
  return { labelsGroup, headerSprite }
}
