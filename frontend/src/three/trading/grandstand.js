import * as THREE from 'three'
import { GREEN_LIGHT } from './config'

const GRANDSTAND_ROWS = 7
const ROW_DEPTH = 2.4
const ROW_HEIGHT = 1.2
const SEAT_COUNT = 1400
const CROWD_PALETTE = [
  0x0ecb81, 0xf6465d, 0x35e0a1, 0xf0b90b, 0xa55eea, 0x00d2ff, 0xe8eef5, 0xff8a3d, 0xff66c4,
]

const createMaterials = () => ({
  concrete: new THREE.MeshStandardMaterial({
    color: 0x2b3f57,
    roughness: 0.72,
    metalness: 0.18,
  }),
  steel: new THREE.MeshStandardMaterial({
    color: 0x38506b,
    roughness: 0.45,
    metalness: 0.5,
  }),
  trim: new THREE.MeshBasicMaterial({ color: GREEN_LIGHT }),
})

const addSteps = (group, length, materials) => {
  for (let row = 0; row < GRANDSTAND_ROWS; row++) {
    const height = (row + 1) * ROW_HEIGHT
    const step = new THREE.Mesh(
      new THREE.BoxGeometry(length, ROW_HEIGHT, ROW_DEPTH),
      materials.concrete
    )
    step.position.set(0, height / 2, row * ROW_DEPTH)
    group.add(step)
  }
}

const addWalls = (group, length, totalDepth, totalHeight, materials) => {
  const backWall = new THREE.Mesh(
    new THREE.BoxGeometry(length + 0.6, totalHeight + 1.6, 0.8),
    materials.concrete
  )
  backWall.position.set(0, (totalHeight + 1.6) / 2, totalDepth - ROW_DEPTH / 2 - 0.1)
  group.add(backWall)
  ;[-1, 1].forEach((side) => {
    const sideWall = new THREE.Mesh(
      new THREE.BoxGeometry(0.8, totalHeight + 1.6, totalDepth),
      materials.concrete
    )
    sideWall.position.set(side * (length / 2 + 0.1), (totalHeight + 1.6) / 2, totalDepth / 2 - ROW_DEPTH / 2)
    group.add(sideWall)
  })
  const frontWall = new THREE.Mesh(new THREE.BoxGeometry(length, 2.6, 0.45), materials.steel)
  frontWall.position.set(0, 1.3, -ROW_DEPTH / 2 - 0.35)
  group.add(frontWall)
  const frontStrip = new THREE.Mesh(new THREE.BoxGeometry(length - 0.4, 0.22, 0.3), materials.trim)
  frontStrip.position.set(0, 2.72, -ROW_DEPTH / 2 - 0.35)
  group.add(frontStrip)
}

const addCrowd = (group, length) => {
  const crowd = new THREE.InstancedMesh(
    new THREE.BoxGeometry(0.6, 0.8, 0.45),
    new THREE.MeshBasicMaterial({ color: 0xffffff }),
    SEAT_COUNT
  )
  const dummy = new THREE.Object3D()
  const color = new THREE.Color()
  for (let index = 0; index < SEAT_COUNT; index++) {
    const row = Math.floor(Math.random() * GRANDSTAND_ROWS)
    dummy.position.set(
      (Math.random() - 0.5) * (length - 4),
      (row + 1) * ROW_HEIGHT + 0.42,
      row * ROW_DEPTH + (Math.random() - 0.5) * 0.7
    )
    dummy.rotation.set(0, Math.random() * 0.6 - 0.3, 0)
    dummy.scale.set(0.8 + Math.random() * 0.45, 0.8 + Math.random() * 0.35, 1)
    dummy.updateMatrix()
    crowd.setMatrixAt(index, dummy.matrix)
    color.setHex(CROWD_PALETTE[Math.floor(Math.random() * CROWD_PALETTE.length)])
    color.multiplyScalar(0.65 + Math.random() * 0.5)
    crowd.setColorAt(index, color)
  }
  crowd.instanceMatrix.needsUpdate = true
  if (crowd.instanceColor) crowd.instanceColor.needsUpdate = true
  group.add(crowd)
}

const addRoof = (group, length, totalDepth, totalHeight, materials) => {
  const roofY = totalHeight + 4.4
  const roof = new THREE.Mesh(
    new THREE.BoxGeometry(length + 5, 0.55, totalDepth + 6),
    materials.steel
  )
  roof.position.set(0, roofY, totalDepth / 2 - ROW_DEPTH / 2)
  group.add(roof)
  const roofTrim = new THREE.Mesh(new THREE.BoxGeometry(length + 4, 0.18, 0.35), materials.trim)
  roofTrim.position.set(0, roofY - 0.36, -ROW_DEPTH / 2 - 2.2)
  group.add(roofTrim)
  ;[-length / 2 - 1.6, length / 2 + 1.6].forEach((x) => {
    const tower = new THREE.Mesh(new THREE.BoxGeometry(1.0, roofY, 1.0), materials.steel)
    tower.position.set(x, roofY / 2, totalDepth - ROW_DEPTH / 2 - 1.2)
    group.add(tower)
  })
}

export const createGrandstand = (length = 80) => {
  const group = new THREE.Group()
  const materials = createMaterials()
  addSteps(group, length, materials)
  const totalDepth = GRANDSTAND_ROWS * ROW_DEPTH
  const totalHeight = GRANDSTAND_ROWS * ROW_HEIGHT
  addWalls(group, length, totalDepth, totalHeight, materials)
  addCrowd(group, length)
  addRoof(group, length, totalDepth, totalHeight, materials)
  return group
}
