<template>
  <div
    ref="dialogRef"
    class="fixed inset-0 z-50 flex touch-none items-center justify-center bg-black/70 p-3 backdrop-blur-sm sm:p-4"
    role="dialog"
    aria-modal="true"
    :aria-label="t('reset.title')"
    @click.self="$emit('close')"
  >
    <div class="glass-card relative max-h-[92dvh] w-full max-w-md overflow-y-auto overscroll-contain p-5 sm:p-7">
      <button
        type="button"
        class="absolute right-2 top-2 inline-flex h-10 w-10 items-center justify-center rounded-lg text-vether-text-secondary transition-colors hover:bg-vether-card/60 hover:text-vether-text"
        :aria-label="t('nav.close')"
        @click="$emit('close')"
      >
        <svg class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
        </svg>
      </button>

      <template v-if="step === 'request'">
        <h3 class="text-xl font-bold">{{ t('reset.title') }}</h3>
        <p class="mt-2 text-sm leading-relaxed text-vether-text-secondary">{{ t('reset.requestSubtitle') }}</p>

        <form class="mt-5 space-y-4" @submit.prevent="submitRequest">
          <div>
            <label class="mb-1.5 block text-xs font-medium uppercase tracking-wider text-vether-text-secondary">
              {{ t('reset.emailLabel') }}
            </label>
            <input
              v-model="form.email"
              type="email"
              required
              autocomplete="email"
              data-autofocus
              class="input-field font-mono sm:text-sm"
            />
          </div>

          <FormError :message="error" />

          <button type="submit" :disabled="loading" class="btn-primary w-full py-3 disabled:cursor-not-allowed disabled:opacity-60">
            {{ loading ? t('login.loading') : t('reset.sendCode') }}
          </button>

          <button type="button" class="mx-auto block text-xs text-vether-text-secondary hover:text-vether-text" @click="$emit('close')">
            {{ t('reset.backToLogin') }}
          </button>
        </form>
      </template>

      <template v-else-if="step === 'confirm'">
        <h3 class="text-xl font-bold">{{ t('reset.title') }}</h3>
        <p class="mt-2 text-sm leading-relaxed text-vether-text-secondary">
          {{ t('reset.codeSent') }} <span class="font-mono text-vether-text">{{ form.email }}</span>
        </p>

        <form class="mt-5 space-y-4" @submit.prevent="submitConfirm">
          <div>
            <label class="mb-1.5 block text-xs font-medium uppercase tracking-wider text-vether-text-secondary">
              {{ t('reset.codeLabel') }}
            </label>
            <input
              v-model="form.code"
              type="text"
              inputmode="numeric"
              :maxlength="RESET_CODE_LENGTH"
              :pattern="`[0-9]{${RESET_CODE_LENGTH}}`"
              required
              autocomplete="one-time-code"
              data-autofocus
              class="input-field text-center font-mono text-2xl tracking-[0.45em]"
            />
          </div>

          <div>
            <label class="mb-1.5 block text-xs font-medium uppercase tracking-wider text-vether-text-secondary">
              {{ t('reset.newPassword') }}
            </label>
            <input
              v-model="form.password"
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
            <label class="mb-1.5 block text-xs font-medium uppercase tracking-wider text-vether-text-secondary">
              {{ t('reset.confirmPassword') }}
            </label>
            <input
              v-model="form.confirm"
              type="password"
              required
              :minlength="PASSWORD_MIN_LENGTH"
              :maxlength="PASSWORD_MAX_BYTES"
              autocomplete="new-password"
              class="input-field font-mono sm:text-sm"
            />
          </div>

          <FormError :message="error" />

          <button type="submit" :disabled="loading" class="btn-primary w-full py-3 disabled:cursor-not-allowed disabled:opacity-60">
            {{ loading ? t('login.loading') : t('reset.resetSubmit') }}
          </button>

          <div class="flex items-center justify-between text-xs">
            <button
              type="button"
              class="text-vether-text-secondary hover:text-vether-text"
              @click="step = 'request'; error = ''"
            >
              {{ t('reset.back') }}
            </button>
            <button
              type="button"
              class="font-medium text-vether-primary-light hover:underline disabled:opacity-50"
              :disabled="loading"
              @click="resendCode"
            >
              {{ t('reset.resendCode') }}
            </button>
          </div>
        </form>
      </template>

      <template v-else>
        <div class="flex flex-col items-center py-3 text-center">
          <div class="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-vether-success/20 text-vether-success">
            <svg class="h-7 w-7" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7" />
            </svg>
          </div>
          <h3 class="text-xl font-bold">{{ t('reset.successTitle') }}</h3>
          <p class="mt-2 text-sm text-vether-text-secondary">{{ t('reset.successText') }}</p>
          <button type="button" class="btn-primary mt-6 w-full py-3" data-autofocus @click="$emit('done')">
            {{ t('reset.toLogin') }}
          </button>
        </div>
      </template>
    </div>
  </div>
</template>

<script setup>
import { nextTick, reactive, ref, watch } from 'vue'
import api from '../../api'
import FormError from '../common/FormError.vue'
import { useI18n } from '../../i18n'
import { useApiError } from '../../utils/apiError'
import { PASSWORD_MAX_BYTES, PASSWORD_MIN_LENGTH, passwordErrorKey } from '../../utils/password'
import { focusFirstIn, useFocusTrap } from '../../composables/useFocusTrap'
import { useScrollLock } from '../../composables/useScrollLock'

const RESET_CODE_LENGTH = 6
const RESET_CODE_PATTERN = new RegExp(`^\\d{${RESET_CODE_LENGTH}}$`)
const FORGOT_PASSWORD_ENDPOINT = '/auth/forgot-password'
const RESET_PASSWORD_ENDPOINT = '/auth/reset-password'

const props = defineProps({
  initialEmail: {
    type: String,
    default: '',
  },
})

const emit = defineEmits(['close', 'done'])

const { t } = useI18n()
const apiError = useApiError()

const dialogRef = ref(null)
const step = ref('request')
const error = ref('')
const loading = ref(false)
const form = reactive({
  email: props.initialEmail,
  code: '',
  password: '',
  confirm: '',
})

useFocusTrap(dialogRef, () => true, () => emit('close'))
useScrollLock(() => true)

const errorText = (err) => apiError(err, 'reset.error')

watch(step, async () => {
  await nextTick()
  focusFirstIn(dialogRef.value)
})

const sendCode = async () => {
  error.value = ''
  loading.value = true
  try {
    await api.post(FORGOT_PASSWORD_ENDPOINT, { email: form.email })
    return true
  } catch (err) {
    error.value = errorText(err)
    return false
  } finally {
    loading.value = false
  }
}

const submitRequest = async () => {
  if (await sendCode()) {
    step.value = 'confirm'
  }
}

const resendCode = async () => {
  await sendCode()
}

const validateConfirmForm = () => {
  const code = form.code.trim()
  if (!RESET_CODE_PATTERN.test(code)) {
    error.value = t('reset.codeInvalid')
    return null
  }
  const passwordError = passwordErrorKey(form.password)
  if (passwordError) {
    error.value = t(passwordError)
    return null
  }
  if (form.password !== form.confirm) {
    error.value = t('reset.passwordMismatch')
    return null
  }
  return code
}

const submitConfirm = async () => {
  error.value = ''
  const code = validateConfirmForm()
  if (!code) return

  loading.value = true
  try {
    await api.post(RESET_PASSWORD_ENDPOINT, {
      email: form.email,
      code,
      new_password: form.password,
    })
    step.value = 'done'
  } catch (err) {
    error.value = errorText(err)
  } finally {
    loading.value = false
  }
}
</script>
