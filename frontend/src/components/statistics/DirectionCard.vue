<template>
  <div class="glass-card p-4 sm:p-6">
    <h3 class="mb-4 text-lg font-semibold">{{ t('stats.byDirection') }}</h3>
    <div class="space-y-4 sm:space-y-6">
      <div v-for="dir in directions" :key="dir.key">
        <div class="mb-2 flex items-center justify-between">
          <span :class="dir.key === 'long' ? 'badge-success' : 'badge-danger'">{{ t(dir.labelKey) }}</span>
          <span class="text-xs text-vether-text-secondary">{{ dir.total }} {{ t('stats.trades').toLowerCase() }}</span>
        </div>
        <div class="mb-2 flex items-end justify-between">
          <span class="font-mono text-sm font-semibold">{{ dir.winRate }}%</span>
          <span
            class="font-mono text-sm font-semibold"
            :class="dir.profit >= 0 ? 'text-vether-success' : 'text-vether-danger'"
          >
            {{ formatMoney(dir.profit, true) }}
          </span>
        </div>
        <div class="h-2 overflow-hidden rounded-full bg-vether-surface">
          <div
            class="h-full rounded-full transition-all duration-500"
            :class="dir.key === 'long' ? 'bg-vether-success' : 'bg-vether-danger'"
            :style="{ width: `${dir.winRate}%` }"
          ></div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { useI18n } from '../../i18n'
import { formatMoney } from '../../utils/format'

const props = defineProps({
  detailed: {
    type: Object,
    required: true,
  },
})

const { t } = useI18n()
const directions = computed(() => [
  { key: 'long', labelKey: 'stats.long', ...props.detailed.long },
  { key: 'short', labelKey: 'stats.short', ...props.detailed.short },
])
</script>
