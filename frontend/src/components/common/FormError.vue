<template>
  <div
    v-if="message"
    class="flex items-start gap-2 rounded-xl border border-vether-accent/40 bg-vether-accent/10 px-4 py-3 text-sm text-vether-accent"
    role="alert"
  >
    <span>{{ message }}</span>
  </div>
</template>

<script setup>
defineProps({
  message: {
    type: String,
    default: '',
  },
})
</script>
