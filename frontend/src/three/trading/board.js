import * as THREE from 'three'
import { roundedRectPath } from '../helpers'
import { GREEN_LIGHT } from './config'

const BOARD_WIDTH = 1024
const BOARD_HEIGHT = 640
const BOARD_PLANE_WIDTH = 36
const BOARD_PLANE_HEIGHT = 22.5
const BOARD_FONT = '"JetBrains Mono", monospace'
const ROW_TOP = 88
const ROW_BOTTOM = 636
const ROW_GAP = 7
const ROW_MARGIN = 40
const ROW_RADIUS = 14
const GAP_SECONDS_FACTOR = 7.0
const ROW_ANIM_SPEED = 8

const drawFrame = (ctx, width, height) => {
  ctx.clearRect(0, 0, width, height)
  ctx.fillStyle = 'rgba(6, 12, 19, 0.97)'
  roundedRectPath(ctx, 0, 0, width, height, 28)
  ctx.fill()
  ctx.strokeStyle = 'rgba(14, 203, 129, 0.55)'
  ctx.lineWidth = 3
  roundedRectPath(ctx, 6, 6, width - 12, height - 12, 24)
  ctx.stroke()
}

const drawHeader = (ctx, width, podium) => {
  ctx.fillStyle = podium ? '#f0b90b' : '#8b9bb0'
  ctx.font = `600 28px ${BOARD_FONT}`
  ctx.fillText(podium ? 'VETHER GP — PODIUM' : 'VETHER GP — STANDINGS', 44, 62)
  ctx.textAlign = 'right'
  ctx.fillStyle = '#0ecb81'
  ctx.fillText('LAP 18 / 24', width - 44, 62)
  ctx.textAlign = 'left'
}

const fillRowBackground = (ctx, width, y, rowHeight, pos, isPlayer) => {
  if (isPlayer) {
    const gradient = ctx.createLinearGradient(ROW_MARGIN, 0, width - ROW_MARGIN, 0)
    gradient.addColorStop(0, 'rgba(14, 203, 129, 0.32)')
    gradient.addColorStop(1, 'rgba(14, 203, 129, 0.06)')
    ctx.fillStyle = gradient
    ctx.strokeStyle = '#0ecb81'
  } else if (pos === 1) {
    ctx.fillStyle = 'rgba(240, 185, 9, 0.10)'
    ctx.strokeStyle = 'rgba(240, 185, 9, 0.5)'
  } else {
    ctx.fillStyle = 'rgba(255,255,255,0.035)'
    ctx.strokeStyle = 'rgba(28, 42, 58, 0.9)'
  }
  ctx.lineWidth = isPlayer ? 3 : 1.5
  roundedRectPath(ctx, ROW_MARGIN, y, width - ROW_MARGIN * 2, rowHeight, ROW_RADIUS)
  ctx.fill()
  ctx.stroke()
}

const drawRowMainText = (ctx, car, pos, baseY, rowHeight, isPlayer) => {
  const mainSize = Math.round(rowHeight * 0.48)
  ctx.font = `700 ${mainSize}px ${BOARD_FONT}`
  ctx.fillStyle = isPlayer ? '#35e0a1' : pos === 1 ? '#f0b90b' : '#8b9bb0'
  ctx.fillText(`P${pos}`, 62, baseY)
  ctx.fillStyle = isPlayer ? '#eafff5' : '#c8d4e2'
  ctx.fillText(car.name, 150, baseY)
}

const drawRowStatus = (ctx, width, car, pos, baseY, smallSize, leaderDist, isPlayer, podium) => {
  ctx.textAlign = 'right'
  if (pos === 1) {
    ctx.fillStyle = isPlayer ? '#0ecb81' : '#f0b90b'
    ctx.font = `700 ${smallSize}px ${BOARD_FONT}`
    const label = isPlayer ? (podium ? '★ WINNER ★' : '★ LEADER') : 'LEADER'
    ctx.fillText(label, width - 62, baseY)
  } else {
    const gapSeconds = (leaderDist - car.dist) * GAP_SECONDS_FACTOR
    ctx.font = `600 ${smallSize}px ${BOARD_FONT}`
    ctx.fillStyle = isPlayer ? '#35e0a1' : '#8b9bb0'
    ctx.fillText(`+${gapSeconds.toFixed(2)}s`, width - 62, baseY)
  }
  ctx.textAlign = 'left'
}

const drawRow = (ctx, width, car, pos, y, rowHeight, rowPos, leaderDist, podium) => {
  const isPlayer = car.isPlayer
  const animIndex = rowPos && rowPos[car.name] !== undefined ? rowPos[car.name] : pos - 1
  const rowY = ROW_TOP + animIndex * (rowHeight + ROW_GAP)
  const mainSize = Math.round(rowHeight * 0.48)
  const smallSize = Math.round(rowHeight * 0.34)

  fillRowBackground(ctx, width, rowY, rowHeight, pos, isPlayer)
  const baseY = rowY + rowHeight / 2 + mainSize * 0.36
  drawRowMainText(ctx, car, pos, baseY, rowHeight, isPlayer)
  drawRowStatus(ctx, width, car, pos, baseY, smallSize, leaderDist, isPlayer, podium)
}

export class LeaderboardBoard {
  constructor(scene) {
    this.group = new THREE.Group()
    this.canvas = document.createElement('canvas')
    this.canvas.width = BOARD_WIDTH
    this.canvas.height = BOARD_HEIGHT
    this.ctx = this.canvas.getContext('2d')
    this.texture = new THREE.CanvasTexture(this.canvas)
    this.texture.colorSpace = THREE.SRGBColorSpace
    this.texture.anisotropy = 8
    this.anim = {}
    this.pulseAmount = 0

    const geometry = new THREE.PlaneGeometry(BOARD_PLANE_WIDTH, BOARD_PLANE_HEIGHT)
    this.group.add(
      new THREE.Mesh(
        geometry,
        new THREE.MeshBasicMaterial({ map: this.texture, transparent: true })
      )
    )
    this.group.add(
      new THREE.LineSegments(
        new THREE.EdgesGeometry(geometry),
        new THREE.LineBasicMaterial({ color: GREEN_LIGHT, transparent: true, opacity: 0.8 })
      )
    )
    this.group.position.set(0, 12, 0)
    this.group.visible = false
    scene.add(this.group)
  }

  show() {
    this.group.visible = true
  }

  hide() {
    this.group.visible = false
  }

  kick() {
    this.pulseAmount = 1
  }

  updatePulse(dt) {
    this.pulseAmount = Math.max(0, this.pulseAmount - dt * 3)
    this.group.scale.setScalar(1 + this.pulseAmount * 0.05)
  }

  resetAnim(standings) {
    this.anim = {}
    standings.forEach((car, index) => {
      this.anim[car.name] = index
    })
  }

  updateAnim(standings, dt) {
    standings.forEach((car, index) => {
      if (this.anim[car.name] === undefined) this.anim[car.name] = index
      this.anim[car.name] += (index - this.anim[car.name]) * Math.min(1, dt * ROW_ANIM_SPEED)
    })
  }

  draw(standings, podium = false, rowPos = null) {
    if (!this.ctx || !standings) return
    const ctx = this.ctx
    const width = BOARD_WIDTH
    const height = BOARD_HEIGHT
    drawFrame(ctx, width, height)
    drawHeader(ctx, width, podium)

    const rows = standings.length
    const rowHeight = Math.min(
      72,
      Math.floor((ROW_BOTTOM - ROW_TOP - ROW_GAP * (rows - 1)) / rows)
    )
    const leaderDist = standings[0].dist
    standings.forEach((car, index) => {
      drawRow(ctx, width, car, index + 1, ROW_TOP, rowHeight, rowPos, leaderDist, podium)
    })
    this.texture.needsUpdate = true
  }
}

const drawWinnerBillboard = (ctx) => {
  ctx.clearRect(0, 0, 1024, 384)
  ctx.fillStyle = 'rgba(6, 14, 11, 0.94)'
  roundedRectPath(ctx, 0, 0, 1024, 384, 40)
  ctx.fill()
  ctx.strokeStyle = '#0ecb81'
  ctx.lineWidth = 6
  roundedRectPath(ctx, 8, 8, 1008, 368, 34)
  ctx.stroke()

  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.font = `800 128px ${BOARD_FONT}`
  ctx.fillStyle = '#eafff5'
  ctx.shadowColor = 'rgba(14, 203, 129, 0.95)'
  ctx.shadowBlur = 46
  ctx.fillText('VETHER WINS', 512, 150)

  ctx.font = `700 64px ${BOARD_FONT}`
  ctx.fillStyle = '#f0b90b'
  ctx.shadowColor = 'rgba(240, 185, 9, 0.8)'
  ctx.shadowBlur = 26
  ctx.fillText('P1 · FINISH', 512, 292)
}

export const createWinnerBillboard = (raceRoot, trackCurve, finishU) => {
  const canvas = document.createElement('canvas')
  canvas.width = 1024
  canvas.height = 384
  drawWinnerBillboard(canvas.getContext('2d'))

  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.anisotropy = 8
  const billboard = new THREE.Mesh(
    new THREE.PlaneGeometry(30, 11.25),
    new THREE.MeshBasicMaterial({ map: texture, transparent: true, side: THREE.DoubleSide })
  )
  const finishPoint = trackCurve.getPointAt(finishU)
  billboard.position.set(finishPoint.x, 11.5, finishPoint.z)
  billboard.visible = false
  raceRoot.add(billboard)
  return billboard
}
