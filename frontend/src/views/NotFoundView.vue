<template>
  <component
    :is="authStore.isAuthenticated ? AppLayout : 'div'"
    :class="authStore.isAuthenticated ? '' : 'flex min-h-[100dvh] items-center justify-center bg-vether-bg px-4'"
  >
    <div class="flex min-h-[60vh] flex-col items-center justify-center px-4 text-center">
      <p class="gradient-text font-mono text-6xl font-black sm:text-7xl">404</p>
      <h2 class="mt-4 text-xl font-bold sm:text-2xl">{{ t('notFound.title') }}</h2>
      <p class="mt-2 max-w-sm text-sm text-vether-text-secondary">{{ t('notFound.subtitle') }}</p>
      <router-link
        :to="authStore.isAuthenticated ? '/' : '/login'"
        class="btn-primary mt-6 inline-flex items-center"
      >
        {{ authStore.isAuthenticated ? t('notFound.back') : t('login.tabLogin') }}
      </router-link>
    </div>
  </component>
</template>

<script setup>
import AppLayout from '../components/layout/AppLayout.vue'
import { useAuthStore } from '../stores/auth'
import { useI18n } from '../i18n'

const authStore = useAuthStore()
const { t } = useI18n()
</script>
