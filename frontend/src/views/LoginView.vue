<template>
  <div class="relative min-h-screen overflow-x-hidden bg-vether-bg">
    <TradingScene3D />

    <div class="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_35%,rgba(5,7,13,0.72)_100%)]"></div>
    <div class="pointer-events-none absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-vether-bg to-transparent"></div>
    <div class="pointer-events-none absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-vether-bg to-transparent"></div>

    <!-- Language switcher -->
    <div class="absolute right-4 top-4 z-20 sm:right-5 sm:top-5">
      <LanguageSwitcher />
    </div>

    <div class="relative z-10 flex min-h-screen flex-col">
      <div class="grid flex-1 grid-cols-1 items-center px-4 pb-6 pt-20 sm:px-10 lg:grid-cols-[1.15fr_0.85fr] lg:px-16 lg:py-0 xl:px-24">
        <!-- Hero side -->
        <div class="hidden lg:flex flex-col justify-center pr-10">
          <div class="inline-flex items-center gap-2 self-start rounded-full border border-vether-primary/30 bg-vether-primary/10 px-4 py-1.5 mb-8 backdrop-blur-sm">
            <span class="h-1.5 w-1.5 rounded-full bg-vether-primary animate-pulse"></span>
            <span class="font-mono text-xs tracking-[0.25em] text-vether-primary-light">{{ t('login.badge') }}</span>
          </div>

          <h1 class="text-[clamp(3.4rem,7vw,6.5rem)] font-black leading-[0.95] tracking-tight text-white">
            VETHER
            <span class="block gradient-text">FOREX</span>
          </h1>

          <p class="mt-6 max-w-xl text-lg leading-relaxed text-vether-text-secondary">
            {{ t('login.heroSubtitle') }}
          </p>

          <div class="mt-10 grid max-w-xl grid-cols-3 gap-4">
            <div v-for="stat in stats" :key="stat.key" class="glass-card px-4 py-3.5">
              <p class="font-mono text-xl font-bold" :class="stat.positive ? 'text-vether-primary' : 'text-vether-accent'">
                {{ stat.value }}
              </p>
              <p class="mt-0.5 text-xs uppercase tracking-wider text-vether-text-secondary">{{ t(stat.key) }}</p>
            </div>
          </div>

          <div class="mt-10 flex items-center gap-6">
            <div class="flex items-center gap-2 text-sm text-vether-text-secondary">
              <span class="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-vether-primary/10 text-vether-primary">
                <svg class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2" />
                </svg>
              </span>
              {{ t('login.featureSystem') }}
            </div>
            <div class="flex items-center gap-2 text-sm text-vether-text-secondary">
              <span class="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-vether-accent/10 text-vether-accent">
                <svg class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
                </svg>
              </span>
              {{ t('login.featureJournal') }}
            </div>
            <div class="flex items-center gap-2 text-sm text-vether-text-secondary">
              <span class="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-vether-warning/10 text-vether-warning">
                <svg class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                </svg>
              </span>
              {{ t('login.featureSkills') }}
            </div>
          </div>
        </div>

        <!-- Auth card -->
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
                  @click="mode = 'login'"
                  class="rounded-lg py-2.5 text-sm font-semibold transition-all duration-300"
                  :class="mode === 'login'
                    ? 'bg-gradient-to-r from-vether-primary to-vether-primary-light text-black shadow-glow'
                    : 'text-vether-text-secondary hover:text-vether-text'"
                >
                  {{ t('login.tabLogin') }}
                </button>
                <button
                  @click="mode = 'register'"
                  class="rounded-lg py-2.5 text-sm font-semibold transition-all duration-300"
                  :class="mode === 'register'
                    ? 'bg-gradient-to-r from-vether-primary to-vether-primary-light text-black shadow-glow'
                    : 'text-vether-text-secondary hover:text-vether-text'"
                >
                  {{ t('login.tabRegister') }}
                </button>
              </div>

              <form @submit.prevent="handleSubmit" class="space-y-4">
                <div v-if="mode === 'register'">
                  <label class="mb-1.5 block text-xs font-medium uppercase tracking-wider text-vether-text-secondary">{{ t('login.fieldEmail') }}</label>
                  <input
                    v-model="form.email"
                    type="email"
                    required
                    autocomplete="email"
                    class="input-field font-mono text-sm"
                  />
                </div>

                <div>
                  <label class="mb-1.5 block text-xs font-medium uppercase tracking-wider text-vether-text-secondary">{{ t('login.fieldUsername') }}</label>
                  <input
                    v-model="form.username"
                    type="text"
                    required
                    autocomplete="username"
                    class="input-field font-mono text-sm"
                  />
                </div>

                <div>
                  <label class="mb-1.5 block text-xs font-medium uppercase tracking-wider text-vether-text-secondary">{{ t('login.fieldPassword') }}</label>
                  <input
                    v-model="form.password"
                    type="password"
                    required
                    autocomplete="current-password"
                    class="input-field font-mono text-sm"
                  />
                  <div v-if="mode === 'login'" class="mt-2 flex justify-end">
                    <button
                      type="button"
                      class="text-xs font-medium text-vether-primary-light hover:underline"
                      @click="openReset"
                    >
                      {{ t('reset.forgotLink') }}
                    </button>
                  </div>
                </div>

                <div
                  v-if="error"
                  class="flex items-start gap-2 rounded-xl border border-vether-accent/40 bg-vether-accent/10 px-4 py-3 text-sm text-vether-accent"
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
                  <span v-else>{{ mode === 'login' ? t('login.submitLogin') : t('login.submitRegister') }}</span>
                </button>
              </form>

              <p class="mt-6 text-center text-xs text-vether-text-secondary">
                {{ mode === 'login' ? t('login.noAccount') : t('login.haveAccount') }}
                <button
                  @click="mode = mode === 'login' ? 'register' : 'login'"
                  class="font-semibold text-vether-primary-light hover:underline"
                >
                  {{ mode === 'login' ? t('login.toRegister') : t('login.toLogin') }}
                </button>
              </p>
            </div>

            <p class="mt-5 text-center text-[11px] text-vether-text-secondary/70">
              {{ t('login.footer') }} · Vether Forex © 2026
            </p>
          </div>
        </div>
      </div>

      <!-- Ticker strip -->
      <div class="ticker-wrap relative z-10 border-t border-vether-border/50 bg-vether-bg/60 backdrop-blur-md py-2.5">
        <div class="ticker items-center whitespace-nowrap font-mono text-xs">
          <span v-for="t2 in tickers" :key="t2.symbol" class="flex flex-shrink-0 items-center gap-2">
            <span class="text-vether-text-secondary">{{ t2.symbol }}</span>
            <span
              class="font-semibold transition-colors duration-300"
              :class="t2.flash === 'up' ? 'text-vether-primary' : t2.flash === 'down' ? 'text-vether-accent' : 'text-vether-text'"
            >
              {{ formatPrice(t2) }}
            </span>
            <span :class="t2.change >= 0 ? 'text-vether-primary' : 'text-vether-accent'">
              {{ t2.change >= 0 ? '▲' : '▼' }} {{ Math.abs(t2.change).toFixed(2) }}%
            </span>
          </span>
        </div>
      </div>
    </div>

    <!-- Password reset modal -->
    <div
      v-if="resetOpen"
      class="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
      @click.self="closeReset"
    >
      <div class="glass-card relative w-full max-w-md p-5 sm:p-7">
        <button
          type="button"
          class="absolute right-3 top-3 rounded-lg p-2 text-vether-text-secondary transition-colors hover:bg-vether-card/60 hover:text-vether-text"
          :aria-label="t('reset.backToLogin')"
          @click="closeReset"
        >
          <svg class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>

        <template v-if="resetStep === 'request'">
          <h3 class="text-xl font-bold">{{ t('reset.title') }}</h3>
          <p class="mt-2 text-sm leading-relaxed text-vether-text-secondary">{{ t('reset.requestSubtitle') }}</p>

          <form class="mt-5 space-y-4" @submit.prevent="submitResetRequest">
            <div>
              <label class="mb-1.5 block text-xs font-medium uppercase tracking-wider text-vether-text-secondary">{{ t('reset.emailLabel') }}</label>
              <input
                v-model="resetForm.email"
                type="email"
                required
                autocomplete="email"
                class="input-field font-mono text-sm"
              />
            </div>

            <div
              v-if="resetError"
              class="flex items-start gap-2 rounded-xl border border-vether-accent/40 bg-vether-accent/10 px-4 py-3 text-sm text-vether-accent"
            >
              <span>{{ resetError }}</span>
            </div>

            <button type="submit" :disabled="resetLoading" class="btn-primary w-full py-3 disabled:cursor-not-allowed disabled:opacity-60">
              {{ resetLoading ? t('login.loading') : t('reset.sendCode') }}
            </button>

            <button type="button" class="mx-auto block text-xs text-vether-text-secondary hover:text-vether-text" @click="closeReset">
              {{ t('reset.backToLogin') }}
            </button>
          </form>
        </template>

        <template v-else-if="resetStep === 'confirm'">
          <h3 class="text-xl font-bold">{{ t('reset.title') }}</h3>
          <p class="mt-2 text-sm leading-relaxed text-vether-text-secondary">
            {{ t('reset.codeSent') }} <span class="font-mono text-vether-text">{{ resetForm.email }}</span>
          </p>

          <form class="mt-5 space-y-4" @submit.prevent="submitResetConfirm">
            <div>
              <label class="mb-1.5 block text-xs font-medium uppercase tracking-wider text-vether-text-secondary">{{ t('reset.codeLabel') }}</label>
              <input
                v-model="resetForm.code"
                type="text"
                inputmode="numeric"
                maxlength="6"
                pattern="[0-9]{6}"
                required
                autocomplete="one-time-code"
                class="input-field text-center font-mono text-2xl tracking-[0.45em]"
              />
            </div>

            <div>
              <label class="mb-1.5 block text-xs font-medium uppercase tracking-wider text-vether-text-secondary">{{ t('reset.newPassword') }}</label>
              <input
                v-model="resetForm.password"
                type="password"
                required
                minlength="6"
                autocomplete="new-password"
                class="input-field font-mono text-sm"
              />
            </div>

            <div>
              <label class="mb-1.5 block text-xs font-medium uppercase tracking-wider text-vether-text-secondary">{{ t('reset.confirmPassword') }}</label>
              <input
                v-model="resetForm.confirm"
                type="password"
                required
                minlength="6"
                autocomplete="new-password"
                class="input-field font-mono text-sm"
              />
            </div>

            <div
              v-if="resetError"
              class="flex items-start gap-2 rounded-xl border border-vether-accent/40 bg-vether-accent/10 px-4 py-3 text-sm text-vether-accent"
            >
              <span>{{ resetError }}</span>
            </div>

            <button type="submit" :disabled="resetLoading" class="btn-primary w-full py-3 disabled:cursor-not-allowed disabled:opacity-60">
              {{ resetLoading ? t('login.loading') : t('reset.resetSubmit') }}
            </button>

            <div class="flex items-center justify-between text-xs">
              <button
                type="button"
                class="text-vether-text-secondary hover:text-vether-text"
                @click="resetStep = 'request'; resetError = ''"
              >
                {{ t('reset.back') }}
              </button>
              <button
                type="button"
                class="font-medium text-vether-primary-light hover:underline disabled:opacity-50"
                :disabled="resetLoading"
                @click="resendResetCode"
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
            <button type="button" class="btn-primary mt-6 w-full py-3" @click="finishReset">
              {{ t('reset.toLogin') }}
            </button>
          </div>
        </template>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted, onUnmounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAuthStore } from '../stores/auth'
import api from '../api'
import { useI18n } from '../i18n'
import TradingScene3D from '../components/three/TradingScene3D.vue'
import LanguageSwitcher from '../components/common/LanguageSwitcher.vue'

const route = useRoute()
const router = useRouter()
const authStore = useAuthStore()
const { t } = useI18n()

const mode = ref(route.query.mode === 'register' ? 'register' : 'login')
const error = ref('')
const form = reactive({
  email: '',
  username: '',
  password: ''
})

const resetOpen = ref(false)
const resetStep = ref('request')
const resetError = ref('')
const resetLoading = ref(false)
const resetForm = reactive({
  email: '',
  code: '',
  password: '',
  confirm: ''
})

const resetErrorText = (err) => {
  const detail = err.response?.data?.detail
  if (Array.isArray(detail)) return detail.map((d) => d.msg).join(', ')
  return detail || t('reset.error')
}

const openReset = () => {
  resetOpen.value = true
  resetStep.value = 'request'
  resetError.value = ''
  resetLoading.value = false
  resetForm.email = form.email || ''
  resetForm.code = ''
  resetForm.password = ''
  resetForm.confirm = ''
}

const closeReset = () => {
  resetOpen.value = false
  resetError.value = ''
  resetLoading.value = false
}

const finishReset = () => {
  closeReset()
  mode.value = 'login'
  form.password = ''
}

const submitResetRequest = async () => {
  resetError.value = ''
  resetLoading.value = true
  try {
    await api.post('/auth/forgot-password', { email: resetForm.email })
    resetStep.value = 'confirm'
  } catch (err) {
    resetError.value = resetErrorText(err)
  } finally {
    resetLoading.value = false
  }
}

const resendResetCode = async () => {
  resetError.value = ''
  resetLoading.value = true
  try {
    await api.post('/auth/forgot-password', { email: resetForm.email })
  } catch (err) {
    resetError.value = resetErrorText(err)
  } finally {
    resetLoading.value = false
  }
}

const submitResetConfirm = async () => {
  resetError.value = ''
  const code = resetForm.code.trim()
  if (code.length !== 6 || !/^\d{6}$/.test(code)) {
    resetError.value = t('reset.codeInvalid')
    return
  }
  if (resetForm.password.length < 6) {
    resetError.value = t('reset.passwordShort')
    return
  }
  if (resetForm.password !== resetForm.confirm) {
    resetError.value = t('reset.passwordMismatch')
    return
  }

  resetLoading.value = true
  try {
    await api.post('/auth/reset-password', {
      email: resetForm.email,
      code,
      new_password: resetForm.password
    })
    resetStep.value = 'done'
  } catch (err) {
    resetError.value = resetErrorText(err)
  } finally {
    resetLoading.value = false
  }
}

const stats = [
  { key: 'login.statWinRate', value: '64.8%', positive: true },
  { key: 'login.statRr', value: '1:2.4', positive: true },
  { key: 'login.statPnl', value: '+$1,284', positive: true },
]

const tickers = ref([
  { symbol: 'EUR/USD', price: 1.0842, change: 0.34, decimals: 4, flash: '' },
  { symbol: 'GBP/USD', price: 1.2671, change: -0.18, decimals: 4, flash: '' },
  { symbol: 'XAU/USD', price: 2642.5, change: 0.92, decimals: 1, flash: '' },
  { symbol: 'USD/JPY', price: 149.83, change: 0.21, decimals: 2, flash: '' },
  { symbol: 'BTC/USDT', price: 96420, change: 1.47, decimals: 0, flash: '' },
  { symbol: 'US30', price: 43215, change: -0.11, decimals: 0, flash: '' },
])

const formatPrice = (item) => {
  return item.price.toLocaleString('en-US', {
    minimumFractionDigits: item.decimals,
    maximumFractionDigits: item.decimals,
  })
}

const volatility = (symbol) => {
  if (symbol.startsWith('BTC')) return 0.0022
  if (symbol === 'XAU/USD') return 0.0011
  if (symbol === 'US30') return 0.0009
  return 0.0004
}

let tickTimer = null
const flashTimers = new Set()

const tick = () => {
  tickers.value.forEach((item) => {
    const vol = volatility(item.symbol)
    const delta = (Math.random() - 0.5) * 2 * vol
    const prev = item.price
    const next = prev * (1 + delta)

    item.price = +next.toFixed(item.decimals)
    item.change = +(item.change + delta * 100).toFixed(2)

    if (item.price !== prev) {
      item.flash = item.price > prev ? 'up' : 'down'
      const id = setTimeout(() => {
        item.flash = ''
        flashTimers.delete(id)
      }, 800)
      flashTimers.add(id)
    }
  })
}

const loadRealRates = async () => {
  try {
    const res = await fetch('https://open.er-api.com/v6/latest/USD')
    if (!res.ok) return
    const data = await res.json()
    const rates = data?.rates
    if (!rates) return

    const map = {
      'EUR/USD': rates.EUR ? 1 / rates.EUR : null,
      'GBP/USD': rates.GBP ? 1 / rates.GBP : null,
      'USD/JPY': rates.JPY || null,
    }

    tickers.value.forEach((item) => {
      const v = map[item.symbol]
      if (v && Number.isFinite(v)) {
        item.price = +v.toFixed(item.decimals)
      }
    })
  } catch (e) {
    // fallback: остаёмся на симулированных значениях
  }
}

onMounted(() => {
  loadRealRates()
  tickTimer = setInterval(tick, 2200)
})

onUnmounted(() => {
  if (tickTimer) clearInterval(tickTimer)
  flashTimers.forEach((id) => clearTimeout(id))
  flashTimers.clear()
})

const handleSubmit = async () => {
  error.value = ''

  try {
    if (mode.value === 'login') {
      await authStore.login(form.username, form.password)
    } else {
      await authStore.register(form.email, form.username, form.password)
    }

    router.push('/')
  } catch (err) {
    const detail = err.response?.data?.detail
    if (Array.isArray(detail)) {
      error.value = detail.map((d) => d.msg).join(', ')
    } else {
      error.value = detail || t('login.errorFallback')
    }
  }
}
</script>

<style scoped>
.ticker-wrap {
  overflow: hidden;
}

.ticker {
  display: flex;
  gap: 2.5rem;
  width: max-content;
  will-change: transform;
  animation: ticker-scroll 64s linear infinite;
}

@keyframes ticker-scroll {
  0%,
  6% {
    transform: translateX(100vw);
  }
  50% {
    transform: translateX(-105%);
  }
  50.01%,
  100% {
    transform: translateX(100vw);
  }
}
</style>
