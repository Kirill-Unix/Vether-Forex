<template>
  <router-link
    :to="to"
    class="group flex items-center gap-3 rounded-xl border border-transparent bg-vether-surface/50 p-4 transition-all hover:border-vether-primary/30 hover:bg-vether-primary/10 sm:gap-4"
  >
    <div class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition-transform group-hover:scale-110 sm:h-12 sm:w-12" :class="style.wrapper">
      <svg class="h-5 w-5 sm:h-6 sm:w-6" :class="style.icon" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" :d="iconPath" />
      </svg>
    </div>
    <div class="min-w-0">
      <p class="font-medium">{{ title }}</p>
      <p class="text-xs text-vether-text-secondary sm:text-sm">{{ description }}</p>
    </div>
  </router-link>
</template>

<script setup>
import { computed } from 'vue'

const STYLES = {
  primary: { wrapper: 'bg-vether-primary/20', icon: 'text-vether-primary-light' },
  accent: { wrapper: 'bg-vether-accent/20', icon: 'text-vether-accent' },
  success: { wrapper: 'bg-vether-success/20', icon: 'text-vether-success' },
}

const props = defineProps({
  to: {
    type: String,
    required: true,
  },
  iconPath: {
    type: String,
    required: true,
  },
  color: {
    type: String,
    default: 'primary',
  },
  title: {
    type: String,
    required: true,
  },
  description: {
    type: String,
    default: '',
  },
})

const style = computed(() => STYLES[props.color] || STYLES.primary)
</script>
