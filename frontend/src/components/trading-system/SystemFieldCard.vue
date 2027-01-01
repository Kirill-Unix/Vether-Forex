<template>
  <div class="glass-card p-4 sm:p-6">
    <h3 class="text-lg font-semibold mb-4 flex items-center gap-2">
      <svg class="w-5 h-5" :class="iconClass" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" :d="iconPath" />
      </svg>
      {{ title }}
    </h3>

    <div>
      <label v-if="label" class="block text-sm font-medium mb-2">{{ label }}</label>
      <textarea
        :value="modelValue"
        rows="4"
        class="input-field min-h-[110px] sm:min-h-[150px]"
        :placeholder="placeholder"
        @input="emit('update:modelValue', $event.target.value)"
      ></textarea>
    </div>
  </div>
</template>

<script setup>
defineProps({
  modelValue: {
    type: String,
    default: '',
  },
  title: {
    type: String,
    required: true,
  },
  label: {
    type: String,
    default: '',
  },
  iconPath: {
    type: String,
    required: true,
  },
  iconClass: {
    type: String,
    required: true,
  },
  placeholder: {
    type: String,
    default: '',
  },
})

const emit = defineEmits(['update:modelValue'])
</script>
