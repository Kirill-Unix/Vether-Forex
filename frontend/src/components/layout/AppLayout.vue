<template>
  <div class="min-h-screen relative overflow-hidden">
    <ChartsBackground />
    <div class="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_30%,rgba(5,7,13,0.6)_100%)]"></div>

    <div class="relative z-10">
      <div class="flex h-screen">
        <AppSidebar />
        <div class="flex-1 flex flex-col overflow-hidden">
          <AppHeader />
          <main class="flex-1 overflow-y-auto p-6">
            <slot />
          </main>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import AppSidebar from './AppSidebar.vue'
import AppHeader from './AppHeader.vue'
import ChartsBackground from '../three/ChartsBackground.vue'
</script>
