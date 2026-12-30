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
import { onMounted, onUnmounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import AppHeader from './AppHeader.vue'
import AppSidebar from './AppSidebar.vue'
import ChartsBackground from '../three/ChartsBackground.vue'
import { useScrollLock } from '../../composables/useScrollLock'
import { getSidebarCollapsed, storeSidebarCollapsed } from '../../utils/storage'

const route = useRoute()
const collapsed = ref(getSidebarCollapsed())
const mobileOpen = ref(false)

useScrollLock(() => mobileOpen.value)

const toggleCollapse = () => {
  collapsed.value = !collapsed.value
  storeSidebarCollapsed(collapsed.value)
}

watch(
  () => route.fullPath,
  () => {
    mobileOpen.value = false
  }
)

const handleEscape = (event) => {
  if (event.key === 'Escape') mobileOpen.value = false
}

onMounted(() => window.addEventListener('keydown', handleEscape))
onUnmounted(() => window.removeEventListener('keydown', handleEscape))
</script>
