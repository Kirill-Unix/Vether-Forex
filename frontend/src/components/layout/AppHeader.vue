<template>
  <header class="h-16 bg-vether-surface/50 backdrop-blur-xl border-b border-vether-border flex items-center justify-between px-6">
    <!-- Page title -->
    <div>
      <h2 class="text-lg font-semibold">{{ pageTitle }}</h2>
      <p class="text-xs text-vether-text-secondary">{{ pageSubtitle }}</p>
    </div>

    <!-- Right side actions -->
    <div class="flex items-center gap-4">
      <!-- Date/Time -->
      <div class="text-right">
        <p class="text-sm font-medium">{{ currentTime }}</p>
        <p class="text-xs text-vether-text-secondary">{{ currentDate }}</p>
      </div>

      <!-- Notification bell -->
      <button class="relative p-2 rounded-xl hover:bg-vether-card/50 transition-colors">
        <svg class="w-5 h-5 text-vether-text-secondary" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
        </svg>
        <span class="absolute top-1.5 right-1.5 w-2 h-2 bg-vether-accent rounded-full animate-pulse"></span>
      </button>
    </div>
  </header>
</template>

<script setup>
import { computed, ref, onMounted, onUnmounted } from 'vue'
import { useRoute } from 'vue-router'

const route = useRoute()
const currentTime = ref('')
const currentDate = ref('')

const pageTitles = {
  '/': { title: 'Dashboard', subtitle: 'Your trading overview' },
  '/trading-system': { title: 'Trading System', subtitle: 'Your strategy & rules' },
  '/journal': { title: 'Trading Journal', subtitle: 'Track your trades' },
  '/skills': { title: 'Skills', subtitle: 'Track your growth' },
  '/notes': { title: 'Notes', subtitle: 'Your insights & ideas' },
}

const pageTitle = computed(() => pageTitles[route.path]?.title || 'Vether Forex')
const pageSubtitle = computed(() => pageTitles[route.path]?.subtitle || '')

const updateTime = () => {
  const now = new Date()
  currentTime.value = now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })
  currentDate.value = now.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })
}

let interval
onMounted(() => {
  updateTime()
  interval = setInterval(updateTime, 1000)
})

onUnmounted(() => {
  clearInterval(interval)
})
</script>
