<template>
  <div class="glass-card-hover p-4 sm:p-6">
    <div class="flex items-start justify-between">
      <div class="flex min-w-0 items-center gap-3">
        <div
          class="hidden h-12 w-12 shrink-0 items-center justify-center rounded-xl sm:flex"
          :class="iconBgClass"
        >
          <svg class="h-6 w-6" :class="iconTextClass" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path v-if="icon === 'chart'" stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
            <path v-else-if="icon === 'trophy'" stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z" />
            <path v-else-if="icon === 'dollar'" stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            <path v-else stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
        </div>
        <div class="min-w-0">
          <p class="text-xs leading-tight text-vether-text-secondary sm:text-sm">{{ title }}</p>
          <p class="mt-1 break-words text-lg font-bold leading-tight tabular-nums sm:text-2xl">{{ displayValue }}</p>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'

const props = defineProps({
  title: String,
  value: [String, Number],
  icon: String,
  color: {
    type: String,
    default: 'primary'
  }
})

const displayValue = computed(() => {
  if (props.value === undefined || props.value === null || props.value === '') return 0
  return props.value
})

const colorClasses = {
  primary: {
    bg: 'bg-vether-primary/20',
    text: 'text-vether-primary-light'
  },
  success: {
    bg: 'bg-vether-success/20',
    text: 'text-vether-success'
  },
  danger: {
    bg: 'bg-vether-danger/20',
    text: 'text-vether-danger'
  },
  warning: {
    bg: 'bg-vether-warning/20',
    text: 'text-vether-warning'
  }
}

const iconBgClass = computed(() => colorClasses[props.color]?.bg || colorClasses.primary.bg)
const iconTextClass = computed(() => colorClasses[props.color]?.text || colorClasses.primary.text)
</script>
