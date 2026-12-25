<template>
  <div ref="canvasContainer" class="fixed inset-0 z-0 pointer-events-none"></div>
</template>

<script setup>
import { ref, onMounted, onUnmounted } from 'vue'
import * as THREE from 'three'

const canvasContainer = ref(null)

const GREEN = 0x0ecb81
const RED = 0xf6465d

let scene, camera, renderer, particles, geometryShapes
let animationId
let mouseX = 0, mouseY = 0

const init = () => {
  if (!canvasContainer.value) return

  scene = new THREE.Scene()

  camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000)
  camera.position.z = 30

  renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true })
  renderer.setSize(window.innerWidth, window.innerHeight)
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
  canvasContainer.value.appendChild(renderer.domElement)

  createParticles()
  createFloatingGeometry()

  scene.add(new THREE.AmbientLight(0x0ecb81, 0.25))

  const pointLight1 = new THREE.PointLight(GREEN, 0.9, 100)
  pointLight1.position.set(10, 10, 10)
  scene.add(pointLight1)

  const pointLight2 = new THREE.PointLight(RED, 0.6, 100)
  pointLight2.position.set(-10, -10, -10)
  scene.add(pointLight2)

  document.addEventListener('mousemove', onMouseMove)
  window.addEventListener('resize', onResize)

  animate()
}

const createParticles = () => {
  const particlesCount = 1600
  const positions = new Float32Array(particlesCount * 3)
  const colors = new Float32Array(particlesCount * 3)

  const cGreen = new THREE.Color(GREEN)
  const cLight = new THREE.Color(0x35e0a1)
  const cRed = new THREE.Color(RED)

  for (let i = 0; i < particlesCount; i++) {
    const i3 = i * 3
    const radius = 50 + Math.random() * 50
    const theta = Math.random() * Math.PI * 2
    const phi = Math.acos(2 * Math.random() - 1)

    positions[i3] = radius * Math.sin(phi) * Math.cos(theta)
    positions[i3 + 1] = radius * Math.sin(phi) * Math.sin(theta)
    positions[i3 + 2] = radius * Math.cos(phi)

    const r = Math.random()
    const color = r < 0.6 ? cGreen : r < 0.82 ? cRed : cLight
    colors[i3] = color.r
    colors[i3 + 1] = color.g
    colors[i3 + 2] = color.b
  }

  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3))
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3))

  const material = new THREE.PointsMaterial({
    size: 0.14,
    vertexColors: true,
    transparent: true,
    opacity: 0.6,
    blending: THREE.AdditiveBlending,
    sizeAttenuation: true,
  })

  particles = new THREE.Points(geometry, material)
  scene.add(particles)
}

const createFloatingGeometry = () => {
  geometryShapes = []

  const shapes = [
    { geometry: new THREE.IcosahedronGeometry(2, 0), pos: [-15, 8, -10], color: GREEN },
    { geometry: new THREE.OctahedronGeometry(1.5, 0), pos: [12, -5, -15], color: RED },
    { geometry: new THREE.TetrahedronGeometry(1.8, 0), pos: [-8, -10, -5], color: GREEN },
    { geometry: new THREE.TorusGeometry(1.5, 0.4, 8, 20), pos: [15, 10, -8], color: GREEN },
    { geometry: new THREE.DodecahedronGeometry(1.2, 0), pos: [0, 12, -12], color: RED },
    { geometry: new THREE.OctahedronGeometry(1, 0), pos: [-12, -3, -18], color: GREEN },
  ]

  shapes.forEach(({ geometry, pos, color }) => {
    const material = new THREE.MeshPhongMaterial({
      color,
      transparent: true,
      opacity: 0.12,
      wireframe: true,
      emissive: color,
      emissiveIntensity: 0.15,
    })

    const mesh = new THREE.Mesh(geometry, material)
    mesh.position.set(...pos)
    mesh.rotation.set(Math.random() * Math.PI, Math.random() * Math.PI, 0)

    mesh.userData = {
      rotSpeed: {
        x: (Math.random() - 0.5) * 0.005,
        y: (Math.random() - 0.5) * 0.005,
        z: (Math.random() - 0.5) * 0.003,
      },
      floatSpeed: Math.random() * 0.5 + 0.5,
      floatAmplitude: Math.random() * 2 + 1,
      initialY: pos[1],
    }

    scene.add(mesh)
    geometryShapes.push(mesh)
  })
}

const onMouseMove = (event) => {
  mouseX = (event.clientX / window.innerWidth) * 2 - 1
  mouseY = -(event.clientY / window.innerHeight) * 2 + 1
}

const onResize = () => {
  if (!camera || !renderer) return
  camera.aspect = window.innerWidth / window.innerHeight
  camera.updateProjectionMatrix()
  renderer.setSize(window.innerWidth, window.innerHeight)
}

const animate = () => {
  animationId = requestAnimationFrame(animate)

  const time = Date.now() * 0.001

  if (particles) {
    particles.rotation.y += 0.0003
    particles.rotation.x += 0.0001
  }

  if (geometryShapes) {
    geometryShapes.forEach((mesh) => {
      const { rotSpeed, floatSpeed, floatAmplitude, initialY } = mesh.userData
      mesh.rotation.x += rotSpeed.x
      mesh.rotation.y += rotSpeed.y
      mesh.rotation.z += rotSpeed.z
      mesh.position.y = initialY + Math.sin(time * floatSpeed) * floatAmplitude
    })
  }

  camera.position.x += (mouseX * 3 - camera.position.x) * 0.02
  camera.position.y += (mouseY * 2 - camera.position.y) * 0.02
  camera.lookAt(scene.position)

  renderer.render(scene, camera)
}

onMounted(() => {
  init()
})

onUnmounted(() => {
  if (animationId) cancelAnimationFrame(animationId)
  document.removeEventListener('mousemove', onMouseMove)
  window.removeEventListener('resize', onResize)
  if (renderer) renderer.dispose()
})
</script>
