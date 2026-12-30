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
                  @click="setMode('login')"
                  class="rounded-lg py-2.5 text-sm font-semibold transition-all duration-300"
                  :class="mode === 'login'
                    ? 'bg-gradient-to-r from-vether-primary to-vether-primary-light text-black shadow-glow'
                    : 'text-vether-text-secondary hover:text-vether-text'"
                >
                  {{ t('login.tabLogin') }}
                </button>
                <button
                  @click="setMode('register')"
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
                    :minlength="mode === 'register' ? PASSWORD_MIN_LENGTH : undefined"
                    :maxlength="PASSWORD_MAX_BYTES"
                    :autocomplete="mode === 'register' ? 'new-password' : 'current-password'"
                    class="input-field font-mono sm:text-sm"
                  />
                  <p v-if="mode === 'register'" class="mt-1.5 text-xs text-vether-text-secondary">
                    {{ t('common.passwordHint') }}
                  </p>
                  <div v-if="mode === 'login'" class="mt-2 flex justify-end">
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
                  @click="setMode(mode === 'login' ? 'register' : 'login')"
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

      <div class="ticker-wrap pb-safe relative z-10 border-t border-vether-border/50 bg-vether-bg/60 py-2.5 backdrop-blur-md">
        <div class="ticker items-center whitespace-nowrap font-mono text-xs">
          <div
            v-for="copy in 2"
            :key="copy"
            class="ticker-group"
            :aria-hidden="copy === 2 ? 'true' : undefined"
          >
            <span v-for="t2 in tickers" :key="t2.symbol" class="flex shrink-0 items-center gap-2">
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
import { ref, reactive, onMounted, onUnmounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAuthStore } from '../stores/auth'
import { useI18n } from '../i18n'
import TradingScene3D from '../components/three/TradingScene3D.vue'
import LanguageSwitcher from '../components/common/LanguageSwitcher.vue'
import PasswordResetModal from '../components/auth/PasswordResetModal.vue'
import { useApiError } from '../utils/apiError'
import { PASSWORD_MAX_BYTES, PASSWORD_MIN_LENGTH, passwordErrorKey } from '../utils/password'

const route = useRoute()
const router = useRouter()
const authStore = useAuthStore()
const { t } = useI18n()
const apiError = useApiError()

const mode = ref(route.query.mode === 'register' ? 'register' : 'login')
const error = ref('')
const form = reactive({
  email: '',
  username: '',
  password: ''
})

const setMode = (next) => {
  if (mode.value === next) return
  mode.value = next
  error.value = ''
}

const resetOpen = ref(false)

const closeReset = () => {
  resetOpen.value = false
}

const finishReset = () => {
  resetOpen.value = false
  mode.value = 'login'
  form.password = ''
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
  } catch {
    return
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
      const passwordError = passwordErrorKey(form.password)
      if (passwordError) {
        error.value = t(passwordError)
        return
      }
      await authStore.register(form.email, form.username, form.password)
    }

    router.push('/')
  } catch (err) {
    error.value = apiError(err, 'login.errorFallback')
  }
}
</script>

<style scoped>
.ticker-wrap {
  overflow: hidden;
}

.ticker {
  display: flex;
  width: max-content;
  will-change: transform;
  animation: ticker-scroll 48s linear infinite;
}

.ticker-group {
  display: flex;
  gap: 2.5rem;
  padding-right: 2.5rem;
}

@keyframes ticker-scroll {
  from {
    transform: translateX(0);
  }
  to {
    transform: translateX(-50%);
  }
}

@media (prefers-reduced-motion: reduce) {
  .ticker {
    animation: none;
  }
}
</style>
