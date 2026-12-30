<template>
  <div class="glass-card p-4 sm:p-6">
    <h3 class="mb-4 text-lg font-semibold">{{ t('stats.distribution') }}</h3>
    <div class="flex flex-col items-center">
      <div class="relative h-44 w-44">
        <svg viewBox="0 0 120 120" class="h-full w-full -rotate-90">
          <circle cx="60" cy="60" :r="donut.r" fill="none" stroke="rgba(255,255,255,0.07)" :stroke-width="donut.strokeWidth" />
          <circle
            v-for="(seg, index) in donut.segments"
            :key="index"
            cx="60"
            cy="60"
            :r="donut.r"
            fill="none"
            :stroke="seg.color"
            :stroke-width="donut.strokeWidth"
            :stroke-dasharray="seg.dasharray"
            :stroke-dashoffset="seg.dashoffset"
          />
        </svg>
        <div class="absolute inset-0 flex flex-col items-center justify-center">
          <span class="text-2xl font-bold">{{ detailed.winRate }}%</span>
          <span class="text-[10px] uppercase tracking-wider text-vether-text-secondary">{{ t('stats.winRate') }}</span>
        </div>
      </div>
      <div class="mt-5 flex flex-wrap justify-center gap-x-4 gap-y-2 text-xs">
        <span v-for="item in legend" :key="item.labelKey" class="flex items-center gap-1.5">
          <span class="h-2 w-2 rounded-full" :class="item.dotClass"></span>
          {{ t(item.labelKey) }}: {{ item.value }}
        </span>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { useI18n } from '../../i18n'
import { buildDonut } from '../../utils/statistics'

const props = defineProps({
  detailed: {
    type: Object,
    required: true,
  },
})

const { t } = useI18n()
const donut = computed(() => buildDonut(props.detailed))

const legend = computed(() => [
  { labelKey: 'stats.winningTrades', value: props.detailed.winningTrades, dotClass: 'bg-vether-success' },
  { labelKey: 'stats.losingTrades', value: props.detailed.losingTrades, dotClass: 'bg-vether-danger' },
  { labelKey: 'stats.breakevenTrades', value: props.detailed.breakevenTrades, dotClass: 'bg-vether-warning' },
])
</script>
