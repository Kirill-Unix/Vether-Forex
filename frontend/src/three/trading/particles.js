import * as THREE from 'three'
import { FULL_PARTICLE_COUNT, GREEN, GREEN_LIGHT, LOW_POWER_PARTICLE_COUNT, RED } from './config'

const PARTICLE_RADIUS_MIN = 10
const PARTICLE_RADIUS_RANGE = 70
const PARTICLE_Y_RANGE = 70
const PARTICLE_SPEED_MIN = 0.3
const PARTICLE_SPEED_RANGE = 1.8
const PARTICLE_GREEN_THRESHOLD = 0.62
const PARTICLE_RED_THRESHOLD = 0.82
const PARTICLE_BURST_FACTOR = 4
const PARTICLE_RISE_SPEED = 1.8
const PARTICLE_Y_LIMIT = 40

export const createParticleField = (scene, lowPower) => {
  const count = lowPower ? LOW_POWER_PARTICLE_COUNT : FULL_PARTICLE_COUNT
  const positions = new Float32Array(count * 3)
  const colors = new Float32Array(count * 3)
  const speeds = new Float32Array(count)
  const green = new THREE.Color(GREEN)
  const red = new THREE.Color(RED)
  const teal = new THREE.Color(GREEN_LIGHT)

  for (let index = 0; index < count; index++) {
    const offset = index * 3
    const radius = PARTICLE_RADIUS_MIN + Math.random() * PARTICLE_RADIUS_RANGE
    const theta = Math.random() * Math.PI * 2
    positions[offset] = Math.cos(theta) * radius
    positions[offset + 1] = (Math.random() - 0.5) * PARTICLE_Y_RANGE
    positions[offset + 2] = Math.sin(theta) * radius - 12

    const choice = Math.random()
    const color = choice < PARTICLE_GREEN_THRESHOLD ? green : choice < PARTICLE_RED_THRESHOLD ? red : teal
    colors[offset] = color.r
    colors[offset + 1] = color.g
    colors[offset + 2] = color.b
    speeds[index] = PARTICLE_SPEED_MIN + Math.random() * PARTICLE_SPEED_RANGE
  }

  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3))
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3))
  const material = new THREE.PointsMaterial({
    size: 0.36,
    vertexColors: true,
    transparent: true,
    opacity: 0.85,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    sizeAttenuation: true,
  })
  const points = new THREE.Points(geometry, material)
  scene.add(points)
  return { points, geometry, speeds }
}

export const updateParticleField = (field, dt, elapsed, burst, visible) => {
  if (!field) return
  field.points.visible = visible
  const positions = field.geometry.attributes.position.array
  const multiplier = 1 + burst * PARTICLE_BURST_FACTOR
  for (let index = 0; index < field.speeds.length; index++) {
    const offset = index * 3
    positions[offset + 1] += field.speeds[index] * dt * PARTICLE_RISE_SPEED * multiplier
    if (positions[offset + 1] > PARTICLE_Y_LIMIT) {
      positions[offset + 1] = -PARTICLE_Y_LIMIT
    }
  }
  field.geometry.attributes.position.needsUpdate = true
  field.points.rotation.y = elapsed * 0.012
}
