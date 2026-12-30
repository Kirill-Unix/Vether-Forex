<template>
  <div class="glass-card p-4 sm:p-6 lg:col-span-2">
    <div class="mb-5 flex flex-wrap items-center justify-between gap-2">
      <h3 class="text-lg font-semibold">{{ chart.title }}</h3>
      <span class="text-[11px] text-vether-text-secondary">{{ t('stats.clickToFilter') }}</span>
    </div>
    <div v-if="chart.rows.length">
      <div class="overflow-x-auto pb-1">
        <div :style="{ minWidth: chartMinWidth + 'px' }">
          <div class="relative flex h-44 items-stretch gap-4 px-2 sm:h-52 sm:gap-6">
            <div class="pointer-events-none absolute inset-x-0 top-1/2 h-px bg-vether-border/70"></div>
            <div
              v-for="row in chart.rows"
              :key="row.key"
              class="relative flex-1 cursor-pointer"
              @click="emit('apply-bar-filter', row)"
            >
              <div
                v-if="row.profit >= 0"
                class="absolute bottom-1/2 left-1/2 w-12 max-w-[70%] -translate-x-1/2 rounded-t-lg bg-gradient-to-t from-vether-success/30 to-vether-success transition-opacity hover:opacity-80"
                :style="{ height: `${monthBarHeight(row.profit)}%` }"
              >
                <span class="absolute -top-5 left-1/2 -translate-x-1/2 whitespace-nowrap font-mono text-[10px] font-semibold text-vether-success">
                  {{ formatMoney(row.profit, true) }}
                </span>
              </div>
              <div
                v-else
                class="absolute left-1/2 top-1/2 w-12 max-w-[70%] -translate-x-1/2 rounded-b-lg bg-gradient-to-b from-vether-danger/30 to-vether-danger transition-opacity hover:opacity-80"
                :style="{ height: `${monthBarHeight(row.profit)}%` }"
              >
                <span class="absolute -bottom-5 left-1/2 -translate-x-1/2 whitespace-nowrap font-mono text-[10px] font-semibold text-vether-danger">
                  {{ formatMoney(row.profit, true) }}
                </span>
              </div>
            </div>
          </div>
          <div class="mt-3 flex gap-4 px-2 sm:gap-6">
            <div
              v-for="row in chart.rows"
              :key="row.key"
              class="flex-1 cursor-pointer text-center"
              @click="emit('apply-bar-filter', row)"
            >
              <p class="text-xs font-medium">{{ row.label }}</p>
              <p class="mt-0.5 text-[10px] text-vether-text-secondary">{{ row.trades }} · {{ row.winRate }}%</p>
            </div>
          </div>
        </div>
      </div>
    </div>
    <p v-else class="text-sm text-vether-text-secondary">{{ t('stats.noData') }}</p>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { useI18n } from '../../i18n'
import { formatMoney } from '../../utils/format'
import {
  buildPeriodChart,
  calculatePeriodBarHeight,
  calculatePeriodChartWidth,
  calculatePeriodMax,
} from '../../utils/statistics'

const props = defineProps({
  detailed: {
    type: Object,
    required: true,
  },
  appliedRange: {
    type: Object,
    required: true,
  },
})

const emit = defineEmits(['apply-bar-filter'])
const { t, locale } = useI18n()

const chart = computed(() =>
  buildPeriodChart(props.detailed, props.appliedRange, locale.value, t)
)
const periodMax = computed(() => calculatePeriodMax(chart.value.rows))
const chartMinWidth = computed(() => calculatePeriodChartWidth(chart.value.rows))
const monthBarHeight = (value) => calculatePeriodBarHeight(value, periodMax.value)
</script>
