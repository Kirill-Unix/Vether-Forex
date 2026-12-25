<template>
  <div class="min-h-screen relative overflow-hidden">
    <Background3D />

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
import Background3D from '../three/Background3D.vue'
</script>
