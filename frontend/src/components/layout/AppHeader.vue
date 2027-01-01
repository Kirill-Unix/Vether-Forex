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
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { useRoute } from 'vue-router'
import { useI18n } from '../../i18n'
import { PAGE_KEY_BY_PATH } from '../../navigation'
import { toDateLocale } from '../../utils/format'
import LanguageSwitcher from '../common/LanguageSwitcher.vue'

defineEmits(['toggle-mobile'])

const TIME_UPDATE_INTERVAL_MS = 1000

const route = useRoute()
const { t, locale } = useI18n()
const currentTime = ref('')
const currentDate = ref('')
let intervalId = null

const pageKey = computed(() => PAGE_KEY_BY_PATH[route.path])
const pageTitle = computed(() => (pageKey.value ? t(`${pageKey.value}.title`) : 'Vether Forex'))
const pageSubtitle = computed(() => (pageKey.value ? t(`${pageKey.value}.subtitle`) : ''))

const updateTime = () => {
  const now = new Date()
  const dateLocale = toDateLocale(locale.value)
  currentTime.value = now.toLocaleTimeString(dateLocale, { hour: '2-digit', minute: '2-digit' })
  currentDate.value = now.toLocaleDateString(dateLocale, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  })
}

onMounted(() => {
  updateTime()
  intervalId = setInterval(updateTime, TIME_UPDATE_INTERVAL_MS)
})

onUnmounted(() => {
  clearInterval(intervalId)
})
</script>
