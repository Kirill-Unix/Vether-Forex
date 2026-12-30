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
            <div v-for="row in accountRows" :key="row.labelKey" class="flex items-center justify-between gap-3">
              <dt class="text-vether-text-secondary">{{ t(row.labelKey) }}</dt>
              <dd class="break-all text-right font-medium">{{ row.value }}</dd>
            </div>
          </dl>
        </div>

        <div class="glass-card p-4 sm:p-6">
          <h3 class="mb-4 flex items-center gap-2 text-lg font-semibold">
            <svg class="h-5 w-5 text-vether-primary-light" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
            </svg>
            {{ t('profile.security') }}
          </h3>
          <form @submit.prevent="handleSubmit" class="space-y-4">
            <div>
              <label for="current-password" class="mb-2 block text-sm font-medium">{{ t('profile.currentPassword') }}</label>
              <input
                id="current-password"
                v-model="form.currentPassword"
                type="password"
                required
                :maxlength="PASSWORD_MAX_BYTES"
                autocomplete="current-password"
                class="input-field font-mono sm:text-sm"
              />
            </div>
            <div>
              <label for="new-password" class="mb-2 block text-sm font-medium">{{ t('profile.newPassword') }}</label>
              <input
                id="new-password"
                v-model="form.newPassword"
                type="password"
                required
                :minlength="PASSWORD_MIN_LENGTH"
                :maxlength="PASSWORD_MAX_BYTES"
                autocomplete="new-password"
                class="input-field font-mono sm:text-sm"
              />
              <p class="mt-1.5 text-xs text-vether-text-secondary">{{ t('common.passwordHint') }}</p>
            </div>
            <div>
              <label for="confirm-password" class="mb-2 block text-sm font-medium">{{ t('profile.confirmPassword') }}</label>
              <input
                id="confirm-password"
                v-model="form.confirmPassword"
                type="password"
                required
                :minlength="PASSWORD_MIN_LENGTH"
                :maxlength="PASSWORD_MAX_BYTES"
                autocomplete="new-password"
                class="input-field font-mono sm:text-sm"
              />
            </div>

            <FormError :message="error" />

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
import { computed, reactive, ref } from 'vue'
import AppLayout from '../components/layout/AppLayout.vue'
import FormError from '../components/common/FormError.vue'
import { useAuthStore } from '../stores/auth'
import { useI18n } from '../i18n'
import { useToast } from '../composables/useToast'
import { useApiError } from '../utils/apiError'
import { PASSWORD_MAX_BYTES, PASSWORD_MIN_LENGTH, passwordErrorKey } from '../utils/password'
import { formatDate } from '../utils/format'

const authStore = useAuthStore()
const { t, locale } = useI18n()
const toast = useToast()
const apiError = useApiError()

const form = reactive({ currentPassword: '', newPassword: '', confirmPassword: '' })
const saving = ref(false)
const error = ref('')

const memberSince = computed(
  () =>
    formatDate(authStore.user?.created_at, locale.value, {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }) || '—'
)

const accountRows = computed(() => [
  { labelKey: 'profile.username', value: authStore.user?.username || '—' },
  { labelKey: 'profile.email', value: authStore.user?.email || '—' },
  { labelKey: 'profile.memberSince', value: memberSince.value },
])

const validatePasswordForm = () => {
  if (!form.currentPassword || !form.newPassword || !form.confirmPassword) {
    error.value = t('profile.fillAll')
    return false
  }
  const passwordError = passwordErrorKey(form.newPassword)
  if (passwordError) {
    error.value = t(passwordError)
    return false
  }
  if (form.newPassword !== form.confirmPassword) {
    error.value = t('profile.mismatch')
    return false
  }
  return true
}

const resetPasswordForm = () => {
  form.currentPassword = ''
  form.newPassword = ''
  form.confirmPassword = ''
}

const handleSubmit = async () => {
  error.value = ''
  if (!validatePasswordForm()) return

  saving.value = true
  try {
    await authStore.changePassword(form.currentPassword, form.newPassword)
    resetPasswordForm()
    toast.success(t('profile.success'))
  } catch (err) {
    error.value = apiError(err)
  } finally {
    saving.value = false
  }
}
</script>
