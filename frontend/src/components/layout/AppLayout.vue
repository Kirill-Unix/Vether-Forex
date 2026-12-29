<template>
  <div class="relative h-[100dvh] overflow-hidden">
    <ChartsBackground />
    <div class="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_30%,rgba(5,7,13,0.6)_100%)]"></div>

    <div class="relative z-10 h-full">
      <div class="flex h-full">
        <div
          v-if="mobileOpen"
          class="fixed inset-0 z-40 touch-none bg-black/60 backdrop-blur-sm lg:hidden"
          @click="mobileOpen = false"
        ></div>

        <AppSidebar
          :collapsed="collapsed"
          :mobile-open="mobileOpen"
          @close="mobileOpen = false"
          @toggle-collapse="toggleCollapse"
        />

        <div class="flex min-w-0 flex-1 flex-col overflow-hidden">
          <AppHeader @toggle-mobile="mobileOpen = !mobileOpen" />
          <main class="flex-1 overflow-y-auto overscroll-contain p-4 sm:p-6">
            <slot />
          </main>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, watch, onMounted, onUnmounted } from 'vue'
import { useRoute } from 'vue-router'
import AppSidebar from './AppSidebar.vue'
import AppHeader from './AppHeader.vue'
import ChartsBackground from '../three/ChartsBackground.vue'
import { useScrollLock } from '../../composables/useScrollLock'

const STORAGE_KEY = 'vether_sidebar_collapsed'

const route = useRoute()
const collapsed = ref(localStorage.getItem(STORAGE_KEY) === '1')
const mobileOpen = ref(false)

useScrollLock(() => mobileOpen.value)

const toggleCollapse = () => {
  collapsed.value = !collapsed.value
  localStorage.setItem(STORAGE_KEY, collapsed.value ? '1' : '0')
}

watch(
  () => route.fullPath,
  () => {
    mobileOpen.value = false
  }
)

const onKeydown = (event) => {
  if (event.key === 'Escape') mobileOpen.value = false
}

onMounted(() => window.addEventListener('keydown', onKeydown))
onUnmounted(() => window.removeEventListener('keydown', onKeydown))
</script>
