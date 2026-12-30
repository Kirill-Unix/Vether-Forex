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

          <div
            v-if="error"
            class="flex items-start gap-2 rounded-xl border border-vether-accent/40 bg-vether-accent/10 px-4 py-3 text-sm text-vether-accent"
          >
            <span>{{ error }}</span>
          </div>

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
              maxlength="6"
              pattern="[0-9]{6}"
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
              minlength="8"
              maxlength="72"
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
              minlength="8"
              maxlength="72"
              autocomplete="new-password"
              class="input-field font-mono sm:text-sm"
            />
          </div>

          <div
            v-if="error"
            class="flex items-start gap-2 rounded-xl border border-vether-accent/40 bg-vether-accent/10 px-4 py-3 text-sm text-vether-accent"
          >
            <span>{{ error }}</span>
          </div>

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
import { reactive, ref, watch, nextTick, onMounted, onUnmounted } from 'vue'
import api from '../../api'
import { useI18n } from '../../i18n'
import { useApiError } from '../../utils/apiError'
import { passwordErrorKey } from '../../utils/password'
import { useFocusTrap } from '../../composables/useFocusTrap'
import { useScrollLock } from '../../composables/useScrollLock'

const props = defineProps({
  initialEmail: {
    type: String,
    default: ''
  }
})

const emit = defineEmits(['close', 'done'])

const { t } = useI18n()
const apiError = useApiError()

const dialogRef = ref(null)

useFocusTrap(dialogRef, () => true)
useScrollLock(() => true)

const onKeydown = (event) => {
  if (event.key === 'Escape') emit('close')
}

onMounted(() => window.addEventListener('keydown', onKeydown))
onUnmounted(() => window.removeEventListener('keydown', onKeydown))

const step = ref('request')
const error = ref('')
const loading = ref(false)
const form = reactive({
  email: props.initialEmail,
  code: '',
  password: '',
  confirm: ''
})

const errorText = (err) => apiError(err, 'reset.error')

// Move focus to the first field/action of the newly rendered step
watch(step, async () => {
  await nextTick()
  const root = dialogRef.value
  if (!root) return
  const target =
    root.querySelector('[data-autofocus]') ||
    root.querySelector('input:not([type="hidden"]):not([disabled]), select:not([disabled]), textarea:not([disabled])') ||
    root.querySelector('button:not([disabled])')
  target?.focus?.()
})

const submitRequest = async () => {
  error.value = ''
  loading.value = true
  try {
    await api.post('/auth/forgot-password', { email: form.email })
    step.value = 'confirm'
  } catch (err) {
    error.value = errorText(err)
  } finally {
    loading.value = false
  }
}

const resendCode = async () => {
  error.value = ''
  loading.value = true
  try {
    await api.post('/auth/forgot-password', { email: form.email })
  } catch (err) {
    error.value = errorText(err)
  } finally {
    loading.value = false
  }
}

const submitConfirm = async () => {
  error.value = ''
  const code = form.code.trim()
  if (!/^\d{6}$/.test(code)) {
    error.value = t('reset.codeInvalid')
    return
  }
  const passwordError = passwordErrorKey(form.password)
  if (passwordError) {
    error.value = t(passwordError)
    return
  }
  if (form.password !== form.confirm) {
    error.value = t('reset.passwordMismatch')
    return
  }

  loading.value = true
  try {
    await api.post('/auth/reset-password', {
      email: form.email,
      code,
      new_password: form.password
    })
    step.value = 'done'
  } catch (err) {
    error.value = errorText(err)
  } finally {
    loading.value = false
  }
}
</script>
