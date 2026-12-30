<template>
  <div class="grid grid-cols-1 gap-4 md:grid-cols-2">
    <TradeHighlightCard title-key="stats.bestTrade" :trade="detailed.bestTrade" tone="best" />
    <TradeHighlightCard title-key="stats.worstTrade" :trade="detailed.worstTrade" tone="worst" />
  </div>
</template>

<script setup>
import TradeHighlightCard from './TradeHighlightCard.vue'

defineProps({
  detailed: {
    type: Object,
    required: true,
  },
})
</script>
