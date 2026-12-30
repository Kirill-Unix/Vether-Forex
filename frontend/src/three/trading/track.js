import * as THREE from 'three'
import { GREEN, RED, TRACK_HALF_W } from './config'
import { createGrandstand } from './grandstand'
import { makeBannerTexture, makeCheckerTexture } from './textures'

const TRACK_SAMPLES = 720
const FINISH_SAMPLES = 240
const STAND_COUNT = 12
const STAND_DISTANCE = TRACK_HALF_W + 8.5
const FINISH_CURVE_STEP = 0.006
const FINISH_CURVE_SAMPLES = 10

const TRACK_POINTS = [
  [267, 0, 62],
  [229, 0, 121],
  [149, 0, 149],
  [43, 0, 130],
  [-68, 0, 136],
  [-183, 0, 133],
  [-260, 0, 65],
  [-276, 0, -50],
  [-214, 0, -143],
  [-96, 0, -180],
  [40, 0, -167],
  [170, 0, -143],
  [257, 0, -68],
  [279, 0, 3],
].map(([x, y, z]) => new THREE.Vector3(x, y, z))

const buildTrackCurve = () =>
  new THREE.CatmullRomCurve3(TRACK_POINTS, true, 'catmullrom', 0.5)

const findFinishU = (curve) => {
  let best = 0.02
  let bestScore = Infinity
  for (let sample = 0; sample < FINISH_SAMPLES; sample++) {
    const u = sample / FINISH_SAMPLES
    let score = 0
    for (const direction of [1, -1]) {
      let previous = curve.getTangentAt(u)
      for (let step = 1; step <= FINISH_CURVE_SAMPLES; step++) {
        const offset = direction * step * FINISH_CURVE_STEP
        const current = curve.getTangentAt((u + offset + 1) % 1)
        score += Math.abs(previous.x * current.z - previous.z * current.x)
        previous = current
      }
    }
    if (score < bestScore) {
      bestScore = score
      best = u
    }
  }
  return best
}

const addGround = (raceRoot) => {
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(2600, 2600),
    new THREE.MeshBasicMaterial({ color: 0x060c13 })
  )
  ground.rotation.x = -Math.PI / 2
  ground.position.y = -0.05
  raceRoot.add(ground)

  const grid = new THREE.GridHelper(2600, 170, 0x0f5b46, 0x0b1a18)
  grid.position.y = 0.005
  grid.material.transparent = true
  grid.material.opacity = 0.26
  raceRoot.add(grid)
}

const buildRibbon = (curve, inner, outer, yLift, colorsFn, right, up) => {
  const positions = new Float32Array((TRACK_SAMPLES + 1) * 2 * 3)
  const colors = colorsFn ? new Float32Array((TRACK_SAMPLES + 1) * 2 * 3) : null
  const indices = []
  for (let index = 0; index <= TRACK_SAMPLES; index++) {
    const u = index / TRACK_SAMPLES
    const point = curve.getPointAt(u)
    const tangent = curve.getTangentAt(u)
    right.crossVectors(tangent, up).normalize()
    const a = point.clone().addScaledVector(right, inner)
    const b = point.clone().addScaledVector(right, outer)
    positions.set([a.x, a.y + yLift, a.z, b.x, b.y + yLift, b.z], index * 6)
    if (colors) {
      const color = colorsFn(index)
      colors.set([color[0], color[1], color[2], color[0], color[1], color[2]], index * 6)
    }
    if (index < TRACK_SAMPLES) {
      const aIndex = index * 2
      const bIndex = aIndex + 1
      indices.push(aIndex, aIndex + 2, bIndex, bIndex, aIndex + 2, aIndex + 3)
    }
  }
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3))
  if (colors) geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3))
  geometry.setIndex(indices)
  return geometry
}

const addTrackSurfaces = (raceRoot, curve) => {
  const right = new THREE.Vector3()
  const up = new THREE.Vector3(0, 1, 0)
  const halfWidth = TRACK_HALF_W
  const asphalt = new THREE.Mesh(
    buildRibbon(curve, -halfWidth, halfWidth, 0, null, right, up),
    new THREE.MeshBasicMaterial({
      color: 0x0a141d,
      transparent: true,
      opacity: 0.96,
      side: THREE.DoubleSide,
    })
  )
  raceRoot.add(asphalt)

  const kerbColors = (index) => {
    const isRed = Math.floor(index / 4) % 2 === 0
    return isRed ? [0.96, 0.24, 0.36] : [0.92, 0.95, 0.98]
  }
  ;[[halfWidth, halfWidth + 1.3], [-halfWidth - 1.3, -halfWidth]].forEach(([inner, outer]) => {
    const kerb = new THREE.Mesh(
      buildRibbon(curve, inner, outer, 0.02, kerbColors, right, up),
      new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide })
    )
    raceRoot.add(kerb)
  })

  raceRoot.add(
    new THREE.Mesh(
      new THREE.TubeGeometry(curve, 640, 0.09, 5, true),
      new THREE.MeshBasicMaterial({ color: 0x1a4a56 })
    )
  )
}

const addGantry = (raceRoot, curve, finishU) => {
  const position = curve.getPointAt(finishU)
  const tangent = curve.getTangentAt(finishU)
  const group = new THREE.Group()
  group.position.copy(position)
  group.rotation.y = Math.atan2(tangent.x, tangent.z)

  const pillarMaterial = new THREE.MeshStandardMaterial({
    color: 0x16202c,
    metalness: 0.6,
    roughness: 0.4,
    emissive: 0x081a12,
    emissiveIntensity: 0.4,
  })
  const halfSpan = TRACK_HALF_W + 2.6
  ;[-halfSpan, halfSpan].forEach((x) => {
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.9, 12.5, 0.9), pillarMaterial)
    pillar.position.set(x, 6.25, 0)
    group.add(pillar)
  })
  const beam = new THREE.Mesh(new THREE.BoxGeometry(halfSpan * 2 + 1.0, 1.7, 1.6), pillarMaterial)
  beam.position.set(0, 12.5, 0)
  group.add(beam)

  const bannerTexture = makeBannerTexture('VETHER GP')
  const bannerMaterial = new THREE.MeshBasicMaterial({ map: bannerTexture, transparent: true })
  const bannerGeometry = new THREE.PlaneGeometry(halfSpan * 2 - 1.6, 1.8)
  const bannerFront = new THREE.Mesh(bannerGeometry, bannerMaterial)
  bannerFront.position.set(0, 11.6, 0.82)
  group.add(bannerFront)
  const bannerBack = new THREE.Mesh(bannerGeometry, bannerMaterial)
  bannerBack.position.set(0, 11.6, -0.82)
  bannerBack.rotation.y = Math.PI
  group.add(bannerBack)

  const startLine = new THREE.Mesh(
    new THREE.PlaneGeometry(TRACK_HALF_W * 2, 3.0),
    new THREE.MeshBasicMaterial({ map: makeCheckerTexture() })
  )
  startLine.rotation.x = -Math.PI / 2
  startLine.position.set(0, 0.05, 0)
  group.add(startLine)
  raceRoot.add(group)
}

const addPoleAndLamp = (raceRoot, point, normal) => {
  const offsetPoint = point.clone().addScaledVector(normal, STAND_DISTANCE - 4)
  const pole = new THREE.Mesh(
    new THREE.BoxGeometry(0.8, 30, 0.8),
    new THREE.MeshStandardMaterial({ color: 0x2b3f57, metalness: 0.5, roughness: 0.4 })
  )
  pole.position.set(offsetPoint.x, 15, offsetPoint.z)
  raceRoot.add(pole)
  const lamp = new THREE.Mesh(
    new THREE.SphereGeometry(1.3, 12, 10),
    new THREE.MeshBasicMaterial({ color: 0xeafff5 })
  )
  lamp.position.set(offsetPoint.x, 30.6, offsetPoint.z)
  raceRoot.add(lamp)
}

const addGrandstands = (raceRoot, curve) => {
  for (let index = 0; index < STAND_COUNT; index++) {
    const u = (index / STAND_COUNT + 0.02) % 1
    const point = curve.getPointAt(u)
    const tangent = curve.getTangentAt(u)
    const normal = new THREE.Vector3().crossVectors(tangent, new THREE.Vector3(0, 1, 0)).normalize()
    if (normal.x * point.x + normal.z * point.z < 0) normal.negate()
    const length = index % 2 === 0 ? 86 : 78
    const stand = createGrandstand(length)
    stand.position.set(point.x + normal.x * STAND_DISTANCE, 0, point.z + normal.z * STAND_DISTANCE)
    stand.rotation.y = Math.atan2(normal.x, normal.z)
    raceRoot.add(stand)
    addPoleAndLamp(raceRoot, point, normal)
  }
}

export const createTrack = (raceRoot) => {
  const curve = buildTrackCurve()
  const finishU = findFinishU(curve)
  addGround(raceRoot)
  addTrackSurfaces(raceRoot, curve)
  addGantry(raceRoot, curve, finishU)
  addGrandstands(raceRoot, curve)
  return { trackCurve: curve, finishU }
}

const createCarMaterials = (bodyHex, neonHex) => ({
  body: new THREE.MeshStandardMaterial({
    color: bodyHex,
    metalness: 0.8,
    roughness: 0.32,
    emissive: bodyHex,
    emissiveIntensity: 0.35,
  }),
  neon: new THREE.MeshStandardMaterial({
    color: neonHex,
    emissive: neonHex,
    emissiveIntensity: 2.6,
    roughness: 0.25,
  }),
  tire: new THREE.MeshStandardMaterial({ color: 0x0c0f14, roughness: 0.9, metalness: 0.1 }),
  lamp: new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xdfffe9, emissiveIntensity: 3 }),
  tail: new THREE.MeshStandardMaterial({ color: RED, emissive: RED, emissiveIntensity: 3.5 }),
})

const addCarChassis = (group, materials) => {
  const plank = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.16, 4.6), materials.body)
  plank.position.y = 0.18
  group.add(plank)

  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.55, 1.5, 10), materials.body)
  nose.rotation.x = Math.PI / 2
  nose.position.set(0, 0.28, 2.75)
  group.add(nose)

  const cockpit = new THREE.Mesh(new THREE.SphereGeometry(0.5, 16, 12), materials.body)
  cockpit.scale.set(0.8, 0.65, 1.6)
  cockpit.position.set(0, 0.42, -0.25)
  group.add(cockpit)

  const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 10), materials.neon)
  helmet.position.set(0, 0.62, -0.2)
  group.add(helmet)

  ;[-1, 1].forEach((side) => {
    const pod = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.3, 2.2), materials.body)
    pod.position.set(side * 0.85, 0.24, -0.35)
    group.add(pod)
    const strip = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.06, 1.7), materials.neon)
    strip.position.set(side * 1.1, 0.36, -0.35)
    group.add(strip)
  })
}

const addCarAero = (group, materials) => {
  const frontWing = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.08, 0.55), materials.neon)
  frontWing.position.set(0, 0.12, 2.55)
  group.add(frontWing)

  const rearWing = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.1, 0.5), materials.neon)
  rearWing.position.set(0, 0.95, -2.15)
  group.add(rearWing)
  ;[-0.95, 0.95].forEach((side) => {
    const support = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.75, 0.3), materials.body)
    support.position.set(side, 0.58, -2.15)
    group.add(support)
  })
}

const addCarLights = (group, materials) => {
  const tailLight = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.1, 0.08), materials.tail)
  tailLight.position.set(0, 0.42, -2.42)
  group.add(tailLight)
  ;[-1, 1].forEach((side) => {
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 8), materials.lamp)
    lamp.position.set(side * 0.45, 0.3, 2.3)
    group.add(lamp)
  })
}

const addCarWheels = (group, materials) => {
  const wheels = []
  const wheelGeometry = new THREE.CylinderGeometry(0.46, 0.46, 0.42, 18)
  const rimGeometry = new THREE.CylinderGeometry(0.22, 0.22, 0.44, 12)
  const positions = [
    [1.02, 0.36, 1.4],
    [-1.02, 0.36, 1.4],
    [1.02, 0.36, -1.4],
    [-1.02, 0.36, -1.4],
  ]
  positions.forEach(([x, y, z]) => {
    const pivot = new THREE.Group()
    pivot.position.set(x, y, z)
    const tire = new THREE.Mesh(wheelGeometry, materials.tire)
    tire.rotation.z = Math.PI / 2
    pivot.add(tire)
    const rim = new THREE.Mesh(rimGeometry, materials.neon)
    rim.rotation.z = Math.PI / 2
    pivot.add(rim)
    group.add(pivot)
    wheels.push(pivot)
  })
  return wheels
}

export const buildCar = (bodyHex, neonHex, isPlayer) => {
  const group = new THREE.Group()
  const materials = createCarMaterials(bodyHex, neonHex)
  addCarChassis(group, materials)
  addCarAero(group, materials)
  addCarLights(group, materials)
  const wheels = addCarWheels(group, materials)
  if (isPlayer) {
    const light = new THREE.PointLight(GREEN, 18, 20, 1.8)
    light.position.set(0, 0.3, 0)
    group.add(light)
  }
  group.scale.setScalar(1.05)
  return { group, wheels }
}
