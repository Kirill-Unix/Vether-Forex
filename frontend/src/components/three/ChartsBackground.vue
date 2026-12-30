<template>
  <div ref="container" class="fixed inset-0 z-0 pointer-events-none"></div>
</template>

<script setup>
import { onMounted, onUnmounted, ref } from 'vue'
import { ChartScene } from '../../three/charts/ChartScene'

const container = ref(null)
let scene = null

onMounted(() => {
  try {
    scene = new ChartScene(container.value)
  } catch (error) {
    console.warn('3D background disabled:', error)
  }
})

onUnmounted(() => {
  scene?.cleanup()
  scene = null
})
</script>
