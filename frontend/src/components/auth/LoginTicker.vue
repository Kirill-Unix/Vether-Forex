<template>
  <div class="ticker-wrap pb-safe relative z-10 border-t border-vether-border/50 bg-vether-bg/60 py-2.5 backdrop-blur-md">
    <div class="ticker items-center whitespace-nowrap font-mono text-xs">
      <div
        v-for="copy in 2"
        :key="copy"
        class="ticker-group"
        :aria-hidden="copy === 2 ? 'true' : undefined"
      >
        <span v-for="item in tickers" :key="item.symbol" class="flex shrink-0 items-center gap-2">
          <span class="text-vether-text-secondary">{{ item.symbol }}</span>
          <span
            class="font-semibold transition-colors duration-300"
            :class="item.flash === 'up' ? 'text-vether-primary' : item.flash === 'down' ? 'text-vether-accent' : 'text-vether-text'"
          >
            {{ formatPrice(item) }}
          </span>
          <span :class="item.change >= 0 ? 'text-vether-primary' : 'text-vether-accent'">
            {{ item.change >= 0 ? '▲' : '▼' }} {{ Math.abs(item.change).toFixed(2) }}%
          </span>
        </span>
      </div>
    </div>
  </div>
</template>

<script setup>
import { useTicker } from '../../composables/useTicker'

const { tickers, formatPrice } = useTicker()
</script>

<style scoped>
.ticker-wrap {
  overflow: hidden;
}

.ticker {
  display: flex;
  width: max-content;
  will-change: transform;
  animation: ticker-scroll 48s linear infinite;
}

.ticker-group {
  display: flex;
  gap: 2.5rem;
  padding-right: 2.5rem;
}

@keyframes ticker-scroll {
  from {
    transform: translateX(0);
  }
  to {
    transform: translateX(-50%);
  }
}

@media (prefers-reduced-motion: reduce) {
  .ticker {
    animation: none;
  }
}
</style>
