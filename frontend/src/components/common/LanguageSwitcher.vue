<template>
  <div class="inline-flex items-center rounded-xl border border-vether-border bg-vether-surface/70 p-0.5 backdrop-blur-md">
    <button
      v-for="lang in langs"
      :key="lang"
      type="button"
      :aria-pressed="locale === lang"
      @click="setLocale(lang)"
      class="rounded-lg px-3.5 py-2 font-mono text-xs font-semibold transition-all duration-300 sm:px-2.5 sm:py-1"
      :class="locale === lang
        ? 'bg-gradient-to-r from-vether-primary to-vether-primary-light text-black shadow-glow'
        : 'text-vether-text-secondary hover:text-vether-text'"
    >
      {{ t(`lang.${lang}`) }}
    </button>
  </div>
</template>

<script setup>
import { useI18n } from '../../i18n'

const { locale, t, setLocale } = useI18n()
const langs = ['ru', 'en']
</script>
