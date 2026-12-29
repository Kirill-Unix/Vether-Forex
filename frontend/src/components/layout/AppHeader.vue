<template>
  <header class="flex h-16 items-center justify-between gap-3 border-b border-vether-border bg-vether-surface/50 px-4 backdrop-blur-xl sm:px-6">
    <div class="flex min-w-0 items-center gap-3">
      <button
        type="button"
        class="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-vether-border/70 bg-vether-surface/60 text-vether-text-secondary transition-colors hover:text-vether-text lg:hidden"
        :aria-label="t('nav.menu')"
        @click="$emit('toggle-mobile')"
      >
        <svg class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 6h16M4 12h16M4 18h16" />
        </svg>
      </button>

      <div class="min-w-0">
        <h2 class="truncate text-base font-semibold sm:text-lg">{{ pageTitle }}</h2>
        <p class="truncate text-[11px] text-vether-text-secondary sm:text-xs">{{ pageSubtitle }}</p>
      </div>
    </div>

    <div class="flex shrink-0 items-center gap-3 sm:gap-4">
      <LanguageSwitcher />

      <div class="hidden text-right md:block">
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

defineEmits(['toggle-mobile'])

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
  '/profile': 'pages.profile',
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
