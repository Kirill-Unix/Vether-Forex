<template>
  <header class="h-16 bg-vether-surface/50 backdrop-blur-xl border-b border-vether-border flex items-center justify-between px-6">
    <!-- Page title -->
    <div>
      <h2 class="text-lg font-semibold">{{ pageTitle }}</h2>
      <p class="text-xs text-vether-text-secondary">{{ pageSubtitle }}</p>
    </div>

    <!-- Right side actions -->
    <div class="flex items-center gap-4">
      <LanguageSwitcher />

      <!-- Date/Time -->
      <div class="text-right">
        <p class="text-sm font-medium">{{ currentTime }}</p>
        <p class="text-xs text-vether-text-secondary">{{ currentDate }}</p>
      </div>
    </div>
  </header>
</template>

<script setup>
import { computed, ref, onMounted, onUnmounted } from 'vue'
import { useRoute } from 'vue-router'
import { useI18n } from '../../i18n'
import LanguageSwitcher from '../common/LanguageSwitcher.vue'

const route = useRoute()
const { t, locale } = useI18n()
const currentTime = ref('')
const currentDate = ref('')

const pageKeys = {
  '/': 'pages.dashboard',
  '/statistics': 'pages.statistics',
  '/trading-system': 'pages.tradingSystem',
  '/journal': 'pages.journal',
  '/skills': 'pages.skills',
  '/notes': 'pages.notes',
}

const pageTitle = computed(() => {
  const key = pageKeys[route.path]
  return key ? t(`${key}.title`) : 'Vether Forex'
})

const pageSubtitle = computed(() => {
  const key = pageKeys[route.path]
  return key ? t(`${key}.subtitle`) : ''
})

const dateLocale = computed(() => (locale.value === 'ru' ? 'ru-RU' : 'en-US'))

const updateTime = () => {
  const now = new Date()
  currentTime.value = now.toLocaleTimeString(dateLocale.value, { hour: '2-digit', minute: '2-digit' })
  currentDate.value = now.toLocaleDateString(dateLocale.value, { weekday: 'short', month: 'short', day: 'numeric' })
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
