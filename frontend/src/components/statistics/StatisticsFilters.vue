<template>
  <div class="glass-card p-3 sm:p-4">
    <div class="flex flex-col gap-3 lg:flex-row lg:flex-wrap lg:items-center">
      <div class="flex flex-wrap items-center gap-1 rounded-xl border border-vether-border/70 bg-vether-surface/50 p-1">
        <button
          v-for="preset in presets"
          :key="preset.key"
          type="button"
          class="rounded-lg px-3 py-2 text-xs font-medium transition-all duration-300 sm:py-1.5"
          :class="activePreset === preset.key
            ? 'bg-gradient-to-r from-vether-primary to-vether-primary-light text-black shadow-glow'
            : 'text-vether-text-secondary hover:text-vether-text'"
          @click="emit('apply-preset', preset.key)"
        >
          {{ t(preset.labelKey) }}
        </button>
      </div>

      <div class="flex w-full flex-col gap-2 lg:ml-auto lg:w-auto lg:flex-row lg:items-center">
        <input
          v-model="monthModel"
          type="month"
          class="input-field w-full py-2 font-mono text-base [color-scheme:dark] sm:text-xs lg:w-auto"
          :aria-label="t('stats.monthLabel')"
          @change="emit('apply-month')"
        />
        <div class="flex flex-col gap-2 min-[360px]:flex-row min-[360px]:items-center">
          <input
            v-model="fromModel"
            type="date"
            class="input-field min-w-0 flex-1 px-2 py-2 font-mono text-base [color-scheme:dark] sm:px-4 sm:text-xs lg:w-auto lg:flex-none"
            :aria-label="t('stats.from')"
          />
          <span class="hidden text-xs text-vether-text-secondary min-[360px]:inline">—</span>
          <input
            v-model="toModel"
            type="date"
            class="input-field min-w-0 flex-1 px-2 py-2 font-mono text-base [color-scheme:dark] sm:px-4 sm:text-xs lg:w-auto lg:flex-none"
            :aria-label="t('stats.to')"
          />
        </div>
        <button type="button" class="btn-primary w-full px-4 py-2 text-xs lg:w-auto" @click="emit('apply-custom')">
          {{ t('stats.apply') }}
        </button>
      </div>
    </div>

    <p v-if="dateError" class="mt-2 text-xs text-vether-accent" role="alert">{{ dateError }}</p>

    <div class="mt-3 flex flex-wrap items-center gap-2 text-[11px] text-vether-text-secondary">
      <span class="uppercase tracking-wider">{{ t('stats.period') }}:</span>
      <span class="font-mono text-vether-text">{{ periodLabel }}</span>
      <span v-if="loading" class="text-vether-primary-light">{{ t('common.loading') }}</span>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { useI18n } from '../../i18n'

const props = defineProps({
  presets: {
    type: Array,
    required: true,
  },
  activePreset: {
    type: String,
    required: true,
  },
  filters: {
    type: Object,
    required: true,
  },
  dateError: {
    type: String,
    default: '',
  },
  loading: {
    type: Boolean,
    default: false,
  },
  periodLabel: {
    type: String,
    required: true,
  },
})

const emit = defineEmits(['update:filters', 'apply-preset', 'apply-month', 'apply-custom'])
const { t } = useI18n()

const makeFilterModel = (key) =>
  computed({
    get: () => props.filters[key],
    set: (value) => emit('update:filters', { ...props.filters, [key]: value }),
  })

const monthModel = makeFilterModel('month')
const fromModel = makeFilterModel('from')
const toModel = makeFilterModel('to')
</script>
