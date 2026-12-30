import * as THREE from 'three'
import { clamp01, easeOutBack, easeOutCubic, smoothstep } from '../helpers'
import {
  CAR_Y,
  CARS_TOTAL,
  FORWARD,
  GREEN,
  LANES,
  LANE_CLEARANCE,
  MIN_GAP,
  PLAYER_DEF,
  RIVAL_DEFS,
  TRAIL_COUNT,
} from './config'
import { createWinnerBillboard } from './board'
import { buildCar, createTrack } from './track'
import { makeNameSprite } from './textures'

const wrap01 = (value) => ((value % 1) + 1) % 1
const LANE_CHANGE_MS = 0.55
const LANE_HOME_MS = 0.6
const BOOST_CLOSE_RATE = 1.2
const MAX_BOOST = 0.02
const BOOST_RAMP = 0.03
const FINISH_PLAYER_SPEED = 0.0925
const FINISH_LEADER_SPEED = 0.0745
const SPACING_RELATIVE = 0.033

const createTrail = (raceRoot) => {
  const positions = new Float32Array(TRAIL_COUNT * 3)
  const colors = new Float32Array(TRAIL_COUNT * 3)
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3))
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3))
  const line = new THREE.Line(
    geometry,
    new THREE.LineBasicMaterial({
      vertexColors: true,
      transparent: true,
      opacity: 0.95,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  )
  line.frustumCulled = false
  raceRoot.add(line)
  return { positions, colors, geometry, line }
}

export class RaceWorld {
  constructor(scene, board, effects) {
    this.board = board
    this.effects = effects
    this.raceRoot = new THREE.Group()
    scene.add(this.raceRoot)
    this.raceRoot.visible = false

    this.tmpA = new THREE.Vector3()
    this.tmpB = new THREE.Vector3()
    this.tmpUp = new THREE.Vector3(0, 1, 0)
    this.tmpQ = new THREE.Quaternion()
    this.tmpColor = new THREE.Color(GREEN)
    this.lookTarget = new THREE.Vector3()

    const track = createTrack(this.raceRoot)
    this.trackCurve = track.trackCurve
    this.finishU = track.finishU

    this.cars = []
    this.trail = null
    this.posCanvas = null
    this.posCtx = null
    this.posTexture = null
    this.posSprite = null
    this.playerBoost = 0
    this.prevPlayerRank = 6
    this.lastStandingsKey = ''
    this.prevFinishU = null
    this.finishLeaderName = ''
    this.winnerT = -1

    this.createCars()
    this.winnerBillboard = createWinnerBillboard(this.raceRoot, this.trackCurve, this.finishU)
  }

  createCars() {
    const allDefs = [
      ...RIVAL_DEFS.map((definition) => ({ ...definition, isPlayer: false })),
      { ...PLAYER_DEF, isPlayer: true },
    ]
    allDefs.forEach((definition) => {
      const { group, wheels } = buildCar(definition.body, definition.neon, definition.isPlayer)
      this.raceRoot.add(group)
      group.add(
        makeNameSprite(definition.name, definition.isPlayer ? 0x35e0a1 : definition.neon)
      )
      const car = {
        name: definition.name,
        isPlayer: Boolean(definition.isPlayer),
        lane: definition.lane,
        laneHome: definition.lane,
        laneCur: definition.lane,
        laneTarget: definition.lane,
        laneTimer: 0,
        baseSpeed: definition.baseSpeed,
        startGap: definition.startGap,
        dist: 0,
        quat: new THREE.Quaternion(),
        bank: 0,
        group,
        wheels,
      }
      if (definition.isPlayer) this.createPositionBadge(group)
      this.cars.push(car)
    })
    this.trail = createTrail(this.raceRoot)
    this.resetRace()
  }

  createPositionBadge(group) {
    this.posCanvas = document.createElement('canvas')
    this.posCanvas.width = 256
    this.posCanvas.height = 128
    this.posCtx = this.posCanvas.getContext('2d')
    this.posTexture = new THREE.CanvasTexture(this.posCanvas)
    this.posTexture.colorSpace = THREE.SRGBColorSpace
    this.posSprite = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: this.posTexture,
        transparent: true,
        depthWrite: false,
      })
    )
    this.posSprite.scale.set(3.4, 1.7, 1)
    this.posSprite.position.set(0, 3.9, 0)
    group.add(this.posSprite)
  }

  getPlayer() {
    return this.cars.find((car) => car.isPlayer)
  }

  computeStandings() {
    return [...this.cars].sort((a, b) => b.dist - a.dist)
  }

  getPlayerRank() {
    return this.computeStandings().findIndex((car) => car.isPlayer) + 1
  }

  resetRace() {
    this.playerBoost = 0
    this.cars.forEach((car) => {
      car.dist = car.isPlayer ? 0 : car.startGap
      car.laneCur = car.laneHome
      car.laneTarget = car.laneHome
      car.laneTimer = 0
      car.bank = 0
    })
    this.prevPlayerRank = this.cars.length
    this.lastStandingsKey = ''
    const standings = this.computeStandings()
    this.board.draw(standings)
    if (this.posCtx) this.drawPositionBadge(CARS_TOTAL)
    this.lastStandingsKey = standings.map((car) => car.name).join(',')
    this.positionAllCars()
  }

  drawPositionBadge(rank) {
    if (!this.posCtx) return
    const ctx = this.posCtx
    ctx.clearRect(0, 0, 256, 128)
    ctx.font = '800 92px "JetBrains Mono", monospace'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillStyle = rank === 1 ? '#f0b90b' : '#35e0a1'
    ctx.shadowColor = rank === 1 ? 'rgba(240,185,9,0.9)' : 'rgba(14,203,129,0.9)'
    ctx.shadowBlur = 26
    ctx.fillText(`P${rank}`, 128, 66)
    this.posTexture.needsUpdate = true
  }

  positionCar(car, dt) {
    const u = wrap01(car.dist)
    const point = this.trackCurve.getPointAt(u)
    const tangent = this.trackCurve.getTangentAt(u)
    car.laneCur += (car.laneTarget - car.laneCur) * Math.min(1, dt * 5)
    this.tmpA.crossVectors(tangent, this.tmpUp).normalize()
    car.group.position.set(point.x + this.tmpA.x * car.laneCur, CAR_Y, point.z + this.tmpA.z * car.laneCur)
    this.tmpB.set(tangent.x, 0, tangent.z).normalize()
    this.tmpQ.setFromUnitVectors(FORWARD, this.tmpB)
    car.quat.copy(this.tmpQ)
    car.group.quaternion.copy(car.quat)
    const spin = dt * 55 * (1 + (car.isPlayer ? this.effects.burst * 0.8 : 0))
    car.wheels.forEach((wheel) => {
      wheel.rotation.x += spin
    })
  }

  positionAllCars() {
    this.cars.forEach((car) => this.positionCar(car, 0))
  }

  laneIsFree(car, lane) {
    return this.cars.every((other) => {
      if (other === car) return true
      const closeDistance = Math.abs(other.dist - car.dist) < SPACING_RELATIVE
      const laneNear =
        Math.abs(other.laneTarget - lane) < LANE_CLEARANCE ||
        Math.abs(other.laneCur - lane) < LANE_CLEARANCE
      return !(closeDistance && laneNear)
    })
  }

  isBlocked(car) {
    return this.cars.some((other) => {
      if (other === car) return false
      const ahead = other.dist - car.dist
      const nearDistance = ahead > 0 && ahead < 0.032
      const laneNear =
        Math.abs(other.laneTarget - car.laneTarget) < LANE_CLEARANCE ||
        Math.abs(other.laneCur - car.laneCur) < LANE_CLEARANCE
      return nearDistance && laneNear
    })
  }

  findBestLane(car) {
    let bestLane = null
    let bestDifference = Infinity
    LANES.forEach((lane) => {
      if (Math.abs(lane - car.laneTarget) < 0.1) return
      if (!this.laneIsFree(car, lane)) return
      const difference = Math.abs(lane - car.laneCur)
      if (difference < bestDifference) {
        bestDifference = difference
        bestLane = lane
      }
    })
    return bestLane
  }

  updateLanes(dt) {
    this.cars.forEach((car) => {
      if (car.laneTimer > 0) car.laneTimer -= dt
      const blocked = this.isBlocked(car)
      if (car.laneTimer > 0) return
      if (blocked) {
        const bestLane = this.findBestLane(car)
        if (bestLane !== null) {
          car.laneTarget = bestLane
          car.laneTimer = LANE_CHANGE_MS
        }
        return
      }
      if (car.laneTarget !== car.laneHome && this.laneIsFree(car, car.laneHome)) {
        car.laneTarget = car.laneHome
        car.laneTimer = LANE_HOME_MS
      }
    })
  }

  enforceSpacing() {
    const sorted = [...this.cars].sort((a, b) => b.dist - a.dist)
    for (let index = 1; index < sorted.length; index++) {
      const behind = sorted[index]
      for (let frontIndex = 0; frontIndex < index; frontIndex++) {
        const front = sorted[frontIndex]
        const gap = front.dist - behind.dist
        const tooClose = gap < MIN_GAP && gap > -MIN_GAP
        const sameLane = Math.abs(front.laneCur - behind.laneCur) < LANE_CLEARANCE
        if (tooClose && sameLane) behind.dist = front.dist - MIN_GAP
      }
    }
  }

  getNearestAhead() {
    const player = this.getPlayer()
    let best = null
    let bestGap = Infinity
    this.cars.forEach((car) => {
      if (car.isPlayer) return
      const gap = car.dist - player.dist
      if (gap > 0.0005 && gap < bestGap) {
        bestGap = gap
        best = car
      }
    })
    return best ? { car: best, gap: bestGap } : null
  }

  setupFinishPack() {
    const player = this.getPlayer()
    const rivals = this.cars.filter((car) => !car.isPlayer).sort((a, b) => b.dist - a.dist)
    const baseLap = Math.floor(Math.max(...this.cars.map((car) => car.dist)))
    const startU = (this.finishU - 0.324 + 1) % 1
    const leaderDist = baseLap + startU
    rivals[0].dist = leaderDist
    player.dist = leaderDist - 0.04
    this.finishLeaderName = rivals[0].name
    for (let index = 1; index < rivals.length; index++) {
      rivals[index].dist = player.dist - 0.01 - (index - 1) * 0.007
    }
    this.cars.forEach((car) => {
      car.laneTarget = car.laneHome
      car.laneTimer = 0
    })
    this.lastStandingsKey = ''
    this.prevPlayerRank = this.getPlayerRank()
    this.drawPositionBadge(this.prevPlayerRank)
    this.board.draw(this.computeStandings(), false)
  }

  startRace(item) {
    this.raceRoot.visible = true
    this.playerBoost = 0
    const player = this.getPlayer()
    if (item.type === 'race' && item.variant === 'finish') {
      this.setupFinishPack()
      this.prevFinishU = wrap01(player.dist)
    }
    if (item.type === 'leaderboard') {
      this.board.show()
      this.board.kick()
      this.board.resetAnim(this.computeStandings())
      this.board.draw(this.computeStandings(), false, this.board.anim)
    } else if (item.type === 'podium') {
      const maxOther = Math.max(
        ...this.cars.filter((car) => !car.isPlayer).map((car) => car.dist)
      )
      if (player && player.dist <= maxOther) player.dist = maxOther + 0.03
      this.drawPositionBadge(1)
      this.prevPlayerRank = 1
      this.lastStandingsKey = ''
      this.board.show()
      this.board.kick()
      this.board.resetAnim(this.computeStandings())
      this.board.draw(this.computeStandings(), true, this.board.anim)
    }
  }

  updateBoost(dt, item, sceneTime) {
    const isFinish = item.type === 'race' && item.variant === 'finish'
    let targetBoost = 0
    if (!isFinish && (item.type === 'race' || item.type === 'leaderboard')) {
      const ahead = this.getNearestAhead()
      if (ahead) {
        const remaining = Math.max(0.45, item.dur - sceneTime)
        targetBoost = Math.min(MAX_BOOST, (ahead.gap / remaining) * BOOST_CLOSE_RATE)
      }
    }
    const maxDelta = BOOST_RAMP * dt
    this.playerBoost += THREE.MathUtils.clamp(targetBoost - this.playerBoost, -maxDelta, maxDelta)
  }

  updateSpeeds(dt, isFinish) {
    this.cars.forEach((car) => {
      let speed
      if (isFinish) {
        speed = car.isPlayer
          ? FINISH_PLAYER_SPEED
          : car.name === this.finishLeaderName
            ? FINISH_LEADER_SPEED
            : car.baseSpeed
      } else {
        speed = car.baseSpeed + (car.isPlayer ? this.playerBoost : 0)
      }
      car.dist += speed * dt
    })
  }

  updateTrail(player, currentNeon) {
    if (!this.raceRoot.visible) return
    this.tmpColor.setHex(currentNeon)
    const playerU = wrap01(player.dist)
    for (let index = 0; index < TRAIL_COUNT; index++) {
      const u = wrap01(playerU - index * 0.0026)
      const point = this.trackCurve.getPointAt(u)
      const tangent = this.trackCurve.getTangentAt(u)
      this.tmpA.crossVectors(tangent, this.tmpUp).normalize()
      this.trail.positions[index * 3] = point.x + this.tmpA.x * player.laneCur
      this.trail.positions[index * 3 + 1] = 0.55
      this.trail.positions[index * 3 + 2] = point.z + this.tmpA.z * player.laneCur
      const fade = Math.pow(1 - index / TRAIL_COUNT, 2.2)
      this.trail.colors[index * 3] = this.tmpColor.r * fade
      this.trail.colors[index * 3 + 1] = this.tmpColor.g * fade
      this.trail.colors[index * 3 + 2] = this.tmpColor.b * fade
    }
    this.trail.geometry.attributes.position.needsUpdate = true
    this.trail.geometry.attributes.color.needsUpdate = true
  }

  updateStandings() {
    const standings = this.computeStandings()
    const key = standings.map((car) => car.name).join(',')
    const rank = standings.findIndex((car) => car.isPlayer) + 1
    if (key === this.lastStandingsKey) return
    this.lastStandingsKey = key
    if (!this.board.group.visible) {
      this.board.draw(standings, false)
    }
    if (rank < this.prevPlayerRank) {
      if (this.raceRoot.visible) {
        this.effects.flash = Math.max(this.effects.flash, 0.85)
        this.effects.burst = Math.max(this.effects.burst, 0.75)
        this.board.kick()
      }
      this.drawPositionBadge(rank)
    }
    this.prevPlayerRank = rank
  }

  updateFinishCrossing(player, dt, rank) {
    const currentU = wrap01(player.dist)
    if (this.prevFinishU !== null) {
      let crossed = false
      if (currentU >= this.prevFinishU) {
        crossed = this.prevFinishU < this.finishU && currentU >= this.finishU
      } else {
        crossed = this.prevFinishU < this.finishU || currentU >= this.finishU
      }
      if (crossed && this.winnerT < 0 && rank === 1) {
        this.winnerT = 0
        if (this.winnerBillboard) this.winnerBillboard.visible = true
        this.effects.flash = Math.max(this.effects.flash, 1)
        this.effects.burst = Math.max(this.effects.burst, 1)
      }
    }
    this.prevFinishU = currentU
    if (this.winnerT >= 0) this.winnerT += dt
  }

  update(dt, sceneTime, item, currentNeon) {
    const player = this.getPlayer()
    const isFinish = item.type === 'race' && item.variant === 'finish'
    this.updateBoost(dt, item, sceneTime)
    this.updateLanes(dt)
    this.updateSpeeds(dt, isFinish)
    this.enforceSpacing()
    this.cars.forEach((car) => this.positionCar(car, dt))
    this.updateTrail(player, currentNeon)
    this.updateStandings()
    if (item.type === 'race' && item.variant === 'finish') {
      const rank = this.computeStandings().findIndex((car) => car.isPlayer) + 1
      this.updateFinishCrossing(player, dt, rank)
    } else if (this.winnerT >= 0) {
      this.winnerT += dt
    }
  }

  updateBoard(dt, podium) {
    this.board.updatePulse(dt)
    const standings = this.computeStandings()
    this.board.updateAnim(standings, dt)
    this.board.draw(standings, podium, this.board.anim)
  }

  updateWinnerBillboard(camera) {
    if (!this.winnerBillboard || !this.winnerBillboard.visible) return
    const scale = Math.max(0.001, easeOutBack(clamp01(this.winnerT / 0.5)))
    this.winnerBillboard.scale.setScalar(scale)
    this.winnerBillboard.lookAt(camera.position)
  }

  leaderboardCamera(camera, st, dur, elapsed) {
    const progress = smoothstep(clamp01(st / (dur - 0.3)))
    const playerRank = this.getPlayerRank()
    const push = playerRank === 1 ? easeOutCubic(clamp01(st / 1.2)) : 0
    camera.position.set(
      Math.sin(elapsed * 1.1) * 0.3,
      12.4 + progress * 1.0 - push * 0.5,
      52 - progress * 15 - push * 7
    )
    this.lookTarget.set(0, 12, 0)
    return 0.02 * Math.sin(elapsed * 0.8)
  }

  finishCamera(camera, st, dur, elapsed, shakeX, shakeY) {
    const player = this.getPlayer()
    const carPosition = player.group.position
    const finishPoint = this.trackCurve.getPointAt(this.finishU)
    const finishTangent = this.trackCurve.getTangentAt(this.finishU)
    this.tmpA.set(finishTangent.x, 0, finishTangent.z).normalize()
    this.tmpB.set(-this.tmpA.z, 0, this.tmpA.x)
    const sideSign = this.tmpB.x * finishPoint.x + this.tmpB.z * finishPoint.z > 0 ? -1 : 1
    const linePosition = new THREE.Vector3(
      finishPoint.x + this.tmpA.x * 14 + this.tmpB.x * 7.5 * sideSign,
      2.9,
      finishPoint.z + this.tmpA.z * 14 + this.tmpB.z * 7.5 * sideSign
    )
    const lineLook = new THREE.Vector3(
      finishPoint.x - this.tmpA.x * 7,
      1.0,
      finishPoint.z - this.tmpA.z * 7
    )
    const tangent = this.trackCurve.getTangentAt(wrap01(player.dist))
    this.tmpA.set(tangent.x, 0, tangent.z).normalize()
    this.tmpB.set(-this.tmpA.z, 0, this.tmpA.x)
    const follow = new THREE.Vector3(
      carPosition.x - this.tmpA.x * 10 + this.tmpB.x * 4.2,
      carPosition.y + 3.2,
      carPosition.z - this.tmpA.z * 10 + this.tmpB.z * 4.2
    )
    const blend = smoothstep(clamp01((st / dur - 0.42) / 0.26))
    camera.position.set(
      THREE.MathUtils.lerp(follow.x, linePosition.x, blend) + shakeX,
      THREE.MathUtils.lerp(follow.y, linePosition.y, blend) + shakeY,
      THREE.MathUtils.lerp(follow.z, linePosition.z, blend)
    )
    this.lookTarget.set(
      THREE.MathUtils.lerp(carPosition.x, lineLook.x, blend),
      THREE.MathUtils.lerp(carPosition.y + 0.8, 1.0, blend),
      THREE.MathUtils.lerp(carPosition.z, lineLook.z, blend)
    )
    return 0.018 * Math.sin(elapsed * 1.1)
  }

  chaseCamera(camera, variant, carPosition, tangent, elapsed, shakeX, shakeY) {
    this.tmpA.set(tangent.x, 0, tangent.z).normalize()
    if (variant === 'chaseLow') {
      camera.position.set(
        carPosition.x - this.tmpA.x * 7.0,
        carPosition.y + 1.8 + shakeY,
        carPosition.z - this.tmpA.z * 7.0
      )
      this.lookTarget.copy(carPosition).addScaledVector(this.tmpA, 2.2)
      this.lookTarget.y += 0.7
      return Math.sin(elapsed * 1.1) * 0.03
    }
    if (variant === 'side') {
      this.tmpB.set(-this.tmpA.z, 0, this.tmpA.x)
      camera.position.set(
        carPosition.x + this.tmpA.x * 8.5 + this.tmpB.x * 4.2,
        carPosition.y + 2.4 + shakeY,
        carPosition.z + this.tmpA.z * 8.5 + this.tmpB.z * 4.2
      )
      this.lookTarget.copy(carPosition).addScaledVector(this.tmpA, -1.2)
      this.lookTarget.y += 0.7
      return 0.025 * Math.sin(elapsed * 1.2)
    }
    camera.position.set(
      carPosition.x - this.tmpA.x * 10.5 + shakeX,
      carPosition.y + 3.4 + shakeY,
      carPosition.z - this.tmpA.z * 10.5
    )
    this.lookTarget.copy(carPosition).addScaledVector(this.tmpA, 2.6)
    this.lookTarget.y += 0.8
    return -0.02 * Math.sin(elapsed * 1.3)
  }

  raceCamera(camera, variant, st, dur, elapsed) {
    const player = this.getPlayer()
    const carPosition = player.group.position
    const progress = clamp01(st / dur)
    const shakeX = Math.sin(elapsed * 3.1) * 0.04
    const shakeY = Math.sin(elapsed * 2.3) * 0.03

    if (variant === 'wide') {
      const angle = 0.6 + progress * 0.4
      camera.position.set(
        Math.sin(angle) * 430 + shakeX,
        225 + shakeY,
        Math.cos(angle) * 430
      )
      this.lookTarget.set(0, -10, 0)
      return 0
    }
    if (variant === 'finish') {
      return this.finishCamera(camera, st, dur, elapsed, shakeX, shakeY)
    }
    const tangent = this.trackCurve.getTangentAt(wrap01(player.dist))
    return this.chaseCamera(camera, variant, carPosition, tangent, elapsed, shakeX, shakeY)
  }
}
