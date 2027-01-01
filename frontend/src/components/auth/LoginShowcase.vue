<template>
  <div class="hidden lg:flex flex-col justify-center pr-10">
    <div class="inline-flex items-center gap-2 self-start rounded-full border border-vether-primary/30 bg-vether-primary/10 px-4 py-1.5 mb-8 backdrop-blur-sm">
      <span class="h-1.5 w-1.5 rounded-full bg-vether-primary animate-pulse"></span>
      <span class="font-mono text-xs tracking-[0.25em] text-vether-primary-light">{{ t('login.badge') }}</span>
    </div>

    <h1 class="text-[clamp(3.4rem,7vw,6.5rem)] font-black leading-[0.95] tracking-tight text-white">
      VETHER
      <span class="block gradient-text">FOREX</span>
    </h1>

    <p class="mt-6 max-w-xl text-lg leading-relaxed text-vether-text-secondary">
      {{ t('login.heroSubtitle') }}
    </p>

    <div class="mt-10 grid max-w-xl grid-cols-3 gap-4">
      <div v-for="stat in stats" :key="stat.key" class="glass-card px-4 py-3.5">
        <p class="font-mono text-xl font-bold" :class="stat.positive ? 'text-vether-primary' : 'text-vether-accent'">
          {{ stat.value }}
        </p>
        <p class="mt-0.5 text-xs uppercase tracking-wider text-vether-text-secondary">{{ t(stat.key) }}</p>
      </div>
    </div>

    <div class="mt-10 flex items-center gap-6">
      <div v-for="feature in features" :key="feature.labelKey" class="flex items-center gap-2 text-sm text-vether-text-secondary">
        <span class="inline-flex h-8 w-8 items-center justify-center rounded-lg" :class="feature.iconClass">
          <svg class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" :d="feature.iconPath" />
          </svg>
        </span>
        {{ t(feature.labelKey) }}
      </div>
    </div>
  </div>
</template>

<script setup>
import { useI18n } from '../../i18n'

const { t } = useI18n()

const stats = [
  { key: 'login.statWinRate', value: '64.8%', positive: true },
  { key: 'login.statRr', value: '1:2.4', positive: true },
  { key: 'login.statPnl', value: '+$1,284', positive: true },
]

const features = [
  {
    labelKey: 'login.featureSystem',
    iconClass: 'bg-vether-primary/10 text-vether-primary',
    iconPath:
      'M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2',
  },
  {
    labelKey: 'login.featureJournal',
    iconClass: 'bg-vether-accent/10 text-vether-accent',
    iconPath: 'M13 7h8m0 0v8m0-8l-8 8-4-4-6 6',
  },
  {
    labelKey: 'login.featureSkills',
    iconClass: 'bg-vether-warning/10 text-vether-warning',
    iconPath:
      'M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z',
  },
]
</script>
