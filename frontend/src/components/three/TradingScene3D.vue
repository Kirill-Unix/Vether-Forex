<template>
  <div ref="container" class="fixed inset-0 z-0 pointer-events-none"></div>
</template>

<script setup>
import { onMounted, onUnmounted, ref } from 'vue'
import { TradingScene } from '../../three/trading/TradingScene'

const container = ref(null)
let scene = null

onMounted(() => {
  try {
    scene = new TradingScene(container.value)
  } catch (error) {
    console.warn('3D scene disabled:', error)
  }
})

onUnmounted(() => {
  scene?.cleanup()
  scene = null
})
</script>
