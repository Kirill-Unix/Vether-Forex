<template>
  <div class="relative min-h-[100dvh] overflow-x-hidden bg-vether-bg">
    <TradingScene3D />

    <div class="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_35%,rgba(5,7,13,0.72)_100%)]"></div>
    <div class="pointer-events-none absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-vether-bg to-transparent"></div>
    <div class="pointer-events-none absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-vether-bg to-transparent"></div>

    <div class="absolute right-4 top-4 z-20 sm:right-5 sm:top-5">
      <LanguageSwitcher />
    </div>

    <div class="relative z-10 flex min-h-[100dvh] flex-col">
      <div class="grid flex-1 grid-cols-1 items-center px-4 pb-6 pt-20 sm:px-10 lg:grid-cols-[1.15fr_0.85fr] lg:px-16 lg:py-0 xl:px-24">
        <LoginShowcase />

        <div class="flex justify-center lg:justify-end">
          <div class="w-full max-w-md">
            <div class="mb-8 text-center lg:hidden">
              <div class="mx-auto mb-4 inline-flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-vether-primary to-vether-primary-light shadow-glow-lg animate-float">
                <svg class="h-8 w-8 text-black" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
                </svg>
              </div>
              <h1 class="text-3xl font-black tracking-tight">VETHER <span class="gradient-text">FOREX</span></h1>
              <p class="mt-1 text-sm text-vether-text-secondary">{{ t('login.brandSub') }}</p>
            </div>

            <div class="glass-card p-5 sm:p-8 relative overflow-visible">
              <div class="pointer-events-none absolute -top-px left-8 right-8 h-px bg-gradient-to-r from-transparent via-vether-primary/70 to-transparent"></div>

              <div class="mb-6 flex items-center gap-3">
                <div class="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-vether-primary to-vether-primary-light shadow-glow">
                  <svg class="h-5 w-5 text-black" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
                  </svg>
                </div>
                <div>
                  <p class="text-lg font-bold leading-none">Vether Forex</p>
                  <p class="mt-1 text-xs text-vether-text-secondary">{{ t('login.brandSub') }}</p>
                </div>
              </div>

              <div class="mb-6 grid grid-cols-2 rounded-xl bg-vether-surface/70 p-1 border border-vether-border/60">
                <button
                  v-for="tab in authModes"
                  :key="tab.value"
                  type="button"
                  @click="setMode(tab.value)"
                  class="rounded-lg py-2.5 text-sm font-semibold transition-all duration-300"
                  :class="mode === tab.value
                    ? 'bg-gradient-to-r from-vether-primary to-vether-primary-light text-black shadow-glow'
                    : 'text-vether-text-secondary hover:text-vether-text'"
                >
                  {{ t(tab.labelKey) }}
                </button>
              </div>

              <form @submit.prevent="handleSubmit" class="space-y-4">
                <div v-if="isRegister">
                  <label class="mb-1.5 block text-xs font-medium uppercase tracking-wider text-vether-text-secondary">{{ t('login.fieldEmail') }}</label>
                  <input
                    v-model="form.email"
                    type="email"
                    required
                    autocomplete="email"
                    class="input-field font-mono sm:text-sm"
                  />
                </div>

                <div>
                  <label class="mb-1.5 block text-xs font-medium uppercase tracking-wider text-vether-text-secondary">{{ t('login.fieldUsername') }}</label>
                  <input
                    v-model="form.username"
                    type="text"
                    required
                    autocomplete="username"
                    class="input-field font-mono sm:text-sm"
                  />
                </div>

                <div>
                  <label class="mb-1.5 block text-xs font-medium uppercase tracking-wider text-vether-text-secondary">{{ t('login.fieldPassword') }}</label>
                  <input
                    v-model="form.password"
                    type="password"
                    required
                    :minlength="isRegister ? PASSWORD_MIN_LENGTH : undefined"
                    :maxlength="PASSWORD_MAX_BYTES"
                    :autocomplete="isRegister ? 'new-password' : 'current-password'"
                    class="input-field font-mono sm:text-sm"
                  />
                  <p v-if="isRegister" class="mt-1.5 text-xs text-vether-text-secondary">
                    {{ t('common.passwordHint') }}
                  </p>
                  <div v-if="mode === AUTH_MODES.LOGIN" class="mt-2 flex justify-end">
                    <button
                      type="button"
                      class="text-xs font-medium text-vether-primary-light hover:underline"
                      @click="resetOpen = true"
                    >
                      {{ t('reset.forgotLink') }}
                    </button>
                  </div>
                </div>

                <div
                  v-if="error"
                  class="flex items-start gap-2 rounded-xl border border-vether-accent/40 bg-vether-accent/10 px-4 py-3 text-sm text-vether-accent"
                  role="alert"
                >
                  <svg class="mt-0.5 h-4 w-4 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  <span>{{ error }}</span>
                </div>

                <button
                  type="submit"
                  :disabled="authStore.isLoading"
                  class="btn-primary mt-2 w-full py-3.5 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <span v-if="authStore.isLoading" class="inline-flex items-center justify-center gap-2">
                    <svg class="h-4 w-4 animate-spin" viewBox="0 0 24 24" fill="none">
                      <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
                      <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z"></path>
                    </svg>
                    {{ t('login.loading') }}
                  </span>
                  <span v-else>{{ isRegister ? t('login.submitRegister') : t('login.submitLogin') }}</span>
                </button>
              </form>

              <p class="mt-6 text-center text-xs text-vether-text-secondary">
                {{ isRegister ? t('login.haveAccount') : t('login.noAccount') }}
                <button
                  type="button"
                  @click="setMode(isRegister ? AUTH_MODES.LOGIN : AUTH_MODES.REGISTER)"
                  class="font-semibold text-vether-primary-light hover:underline"
                >
                  {{ isRegister ? t('login.toLogin') : t('login.toRegister') }}
                </button>
              </p>
            </div>

            <p class="mt-5 text-center text-[11px] text-vether-text-secondary/70">
              {{ t('login.footer') }} · Vether Forex © 2026
            </p>
          </div>
        </div>
      </div>

      <LoginTicker />
    </div>

    <PasswordResetModal
      v-if="resetOpen"
      :initial-email="form.email"
      @close="closeReset"
      @done="finishReset"
    />
  </div>
</template>

<script setup>
import { computed, reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAuthStore } from '../stores/auth'
import { useI18n } from '../i18n'
import LoginShowcase from '../components/auth/LoginShowcase.vue'
import LoginTicker from '../components/auth/LoginTicker.vue'
import PasswordResetModal from '../components/auth/PasswordResetModal.vue'
import LanguageSwitcher from '../components/common/LanguageSwitcher.vue'
import TradingScene3D from '../components/three/TradingScene3D.vue'
import { useApiError } from '../utils/apiError'
import { PASSWORD_MAX_BYTES, PASSWORD_MIN_LENGTH, passwordErrorKey } from '../utils/password'

const AUTH_MODES = {
  LOGIN: 'login',
  REGISTER: 'register',
}

const authModes = [
  { value: AUTH_MODES.LOGIN, labelKey: 'login.tabLogin' },
  { value: AUTH_MODES.REGISTER, labelKey: 'login.tabRegister' },
]

const route = useRoute()
const router = useRouter()
const authStore = useAuthStore()
const { t } = useI18n()
const apiError = useApiError()

const mode = ref(route.query.mode === AUTH_MODES.REGISTER ? AUTH_MODES.REGISTER : AUTH_MODES.LOGIN)
const error = ref('')
const resetOpen = ref(false)
const form = reactive({
  email: '',
  username: '',
  password: '',
})

const isRegister = computed(() => mode.value === AUTH_MODES.REGISTER)

const setMode = (nextMode) => {
  if (mode.value === nextMode) return
  mode.value = nextMode
  error.value = ''
}

const closeReset = () => {
  resetOpen.value = false
}

const finishReset = () => {
  resetOpen.value = false
  mode.value = AUTH_MODES.LOGIN
  form.password = ''
}

const authenticate = async () => {
  if (mode.value === AUTH_MODES.LOGIN) {
    await authStore.login(form.username, form.password)
    return true
  }
  const passwordError = passwordErrorKey(form.password)
  if (passwordError) {
    error.value = t(passwordError)
    return false
  }
  await authStore.register(form.email, form.username, form.password)
  return true
}

const handleSubmit = async () => {
  error.value = ''
  try {
    if (await authenticate()) {
      router.push('/')
    }
  } catch (err) {
    error.value = apiError(err, 'login.errorFallback')
  }
}
</script>
