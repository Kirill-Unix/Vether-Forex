<template>
  <AppLayout>
    <div class="flex min-h-[60vh] flex-col items-center justify-center px-4 text-center">
      <p class="gradient-text font-mono text-6xl font-black sm:text-7xl">404</p>
      <h2 class="mt-4 text-xl font-bold sm:text-2xl">{{ t('notFound.title') }}</h2>
      <p class="mt-2 max-w-sm text-sm text-vether-text-secondary">{{ t('notFound.subtitle') }}</p>
      <router-link to="/" class="btn-primary mt-6 inline-flex items-center">
        {{ t('notFound.back') }}
      </router-link>
    </div>
  </AppLayout>
</template>

<script setup>
import AppLayout from '../components/layout/AppLayout.vue'
import { useI18n } from '../i18n'

const { t } = useI18n()
</script>
