<template>
  <AppLayout>
    <div class="space-y-4 sm:space-y-6">
      <div class="hidden min-w-0 sm:block">
        <h2 class="text-xl font-bold sm:text-2xl">{{ t('pages.profile.title') }}</h2>
        <p class="mt-1 text-sm text-vether-text-secondary sm:text-base">{{ t('pages.profile.subtitle') }}</p>
      </div>

      <div class="mx-auto grid w-full max-w-3xl grid-cols-1 gap-4 sm:gap-6">
        <div class="glass-card p-4 sm:p-6">
          <h3 class="mb-4 flex items-center gap-2 text-lg font-semibold">
            <svg class="h-5 w-5 text-vether-primary-light" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
            </svg>
            {{ t('profile.account') }}
          </h3>
          <dl class="space-y-3 text-sm">
            <div class="flex items-center justify-between gap-3">
              <dt class="text-vether-text-secondary">{{ t('profile.username') }}</dt>
              <dd class="break-all text-right font-medium">{{ authStore.user?.username || '—' }}</dd>
            </div>
            <div class="flex items-center justify-between gap-3">
              <dt class="text-vether-text-secondary">{{ t('profile.email') }}</dt>
              <dd class="break-all text-right font-medium">{{ authStore.user?.email || '—' }}</dd>
            </div>
            <div class="flex items-center justify-between gap-3">
              <dt class="text-vether-text-secondary">{{ t('profile.memberSince') }}</dt>
              <dd class="text-right font-medium">{{ memberSince }}</dd>
            </div>
          </dl>
        </div>

        <div class="glass-card p-4 sm:p-6">
          <h3 class="mb-4 flex items-center gap-2 text-lg font-semibold">
            <svg class="h-5 w-5 text-vether-primary-light" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
            </svg>
            {{ t('profile.changePassword') }}
          </h3>
          <form @submit.prevent="handleSubmit" class="space-y-4">
            <div>
              <label for="current-password" class="mb-2 block text-sm font-medium">{{ t('profile.currentPassword') }}</label>
              <input
                id="current-password"
                v-model="form.current"
                type="password"
                required
                maxlength="72"
                autocomplete="current-password"
                class="input-field font-mono sm:text-sm"
              />
            </div>
            <div>
              <label for="new-password" class="mb-2 block text-sm font-medium">{{ t('profile.newPassword') }}</label>
              <input
                id="new-password"
                v-model="form.next"
                type="password"
                required
                minlength="8"
                maxlength="72"
                autocomplete="new-password"
                class="input-field font-mono sm:text-sm"
              />
              <p class="mt-1.5 text-xs text-vether-text-secondary">{{ t('common.passwordHint') }}</p>
            </div>
            <div>
              <label for="confirm-password" class="mb-2 block text-sm font-medium">{{ t('profile.confirmPassword') }}</label>
              <input
                id="confirm-password"
                v-model="form.confirm"
                type="password"
                required
                minlength="8"
                maxlength="72"
                autocomplete="new-password"
                class="input-field font-mono sm:text-sm"
              />
            </div>

            <div
              v-if="error"
              class="rounded-xl border border-vether-accent/40 bg-vether-accent/10 px-4 py-3 text-sm text-vether-accent"
              role="alert"
            >
              {{ error }}
            </div>

            <button
              type="submit"
              :disabled="saving"
              class="btn-primary w-full disabled:cursor-not-allowed disabled:opacity-60"
            >
              {{ t('profile.submit') }}
            </button>
          </form>
        </div>
      </div>
    </div>
  </AppLayout>
</template>

<script setup>
import { reactive, ref, computed, onMounted } from 'vue'
import AppLayout from '../components/layout/AppLayout.vue'
import api from '../api'
import { useAuthStore } from '../stores/auth'
import { useI18n } from '../i18n'
import { useToast } from '../composables/useToast'
import { useApiError } from '../utils/apiError'
import { passwordErrorKey } from '../utils/password'
import { toDateLocale } from '../utils/format'

const authStore = useAuthStore()
const { t, locale } = useI18n()
const toast = useToast()
const apiError = useApiError()

const form = reactive({ current: '', next: '', confirm: '' })
const saving = ref(false)
const error = ref('')

const memberSince = computed(() => {
  const raw = authStore.user?.created_at
  if (!raw) return '—'
  const date = new Date(raw)
  if (Number.isNaN(date.getTime())) return '—'
  return date.toLocaleDateString(toDateLocale(locale.value), {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })
})

const handleSubmit = async () => {
  error.value = ''
  if (!form.current || !form.next || !form.confirm) {
    error.value = t('profile.fillAll')
    return
  }
  const passwordError = passwordErrorKey(form.next)
  if (passwordError) {
    error.value = t(passwordError)
    return
  }
  if (form.next !== form.confirm) {
    error.value = t('profile.mismatch')
    return
  }

  saving.value = true
  try {
    await api.post('/auth/change-password', {
      current_password: form.current,
      new_password: form.next,
    })
    form.current = ''
    form.next = ''
    form.confirm = ''
    toast.success(t('profile.success'))
  } catch (err) {
    error.value = apiError(err)
  } finally {
    saving.value = false
  }
}

onMounted(() => {
  if (authStore.token && !authStore.user) authStore.fetchUser()
})
</script>
