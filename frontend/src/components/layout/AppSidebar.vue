<template>
  <aside
    ref="sidebarRef"
    class="fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r border-vether-border bg-vether-surface/90 backdrop-blur-xl transition-all duration-300 lg:relative lg:z-auto lg:translate-x-0"
    :class="[mobileOpen ? 'translate-x-0 shadow-2xl' : '-translate-x-full', collapsed ? 'lg:w-20' : 'lg:w-64']"
    :inert="sidebarHidden ? true : null"
    :aria-hidden="sidebarHidden ? 'true' : null"
  >
    <div class="flex items-center justify-between border-b border-vether-border" :class="collapsed ? 'p-4 lg:px-3' : 'p-4 sm:p-6'">
      <router-link
        to="/"
        class="group flex min-w-0 items-center gap-3 transition-opacity hover:opacity-90"
        :class="collapsed ? 'lg:justify-center' : ''"
        @click="$emit('close')"
      >
        <div class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-vether-primary to-vether-primary-light shadow-glow transition-transform group-hover:scale-105">
          <svg class="h-6 w-6 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
          </svg>
        </div>
        <div class="min-w-0" :class="collapsed ? 'lg:hidden' : ''">
          <h1 class="text-xl font-bold gradient-text">Vether</h1>
          <p class="truncate text-xs text-vether-text-secondary">{{ t('brand.sub') }}</p>
        </div>
      </router-link>

      <button
        type="button"
        class="ml-2 inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-vether-text-secondary transition-colors hover:bg-vether-card/60 hover:text-vether-text lg:hidden"
        :aria-label="t('nav.closeMenu')"
        data-autofocus
        @click="$emit('close')"
      >
        <svg class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
        </svg>
      </button>
    </div>

    <nav class="flex-1 space-y-1 overflow-y-auto p-3 lg:p-4">
      <router-link
        v-for="item in navItems"
        :key="item.path"
        :to="item.path"
        :title="collapsed ? t(item.labelKey) : undefined"
        class="group flex items-center gap-3 rounded-xl px-4 py-3 transition-all duration-300"
        :class="[
          collapsed ? 'lg:justify-center lg:gap-0 lg:px-0' : '',
          isActive(item.path)
            ? 'border border-vether-primary/30 bg-vether-primary/20 text-vether-primary-light shadow-glow'
            : 'text-vether-text-secondary hover:bg-vether-card/50 hover:text-vether-text'
        ]"
        @click="$emit('close')"
      >
        <component :is="item.icon" class="h-5 w-5 shrink-0" />
        <span class="truncate font-medium" :class="collapsed ? 'lg:hidden' : ''">{{ t(item.labelKey) }}</span>
        <div
          v-if="isActive(item.path)"
          class="ml-auto h-1.5 w-1.5 shrink-0 animate-pulse rounded-full bg-vether-primary-light"
          :class="collapsed ? 'lg:hidden' : ''"
        ></div>
      </router-link>
    </nav>

    <div class="border-t border-vether-border p-3 pb-safe lg:p-4">
      <div
        class="flex items-center gap-3 px-2 py-2"
        :class="collapsed ? 'lg:flex-col lg:gap-2 lg:px-0' : 'lg:px-3'"
      >
        <div class="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-vether-primary to-vether-accent text-sm font-bold text-white">
          {{ userInitial }}
        </div>
        <div class="min-w-0 flex-1" :class="collapsed ? 'lg:hidden' : ''">
          <p class="truncate text-sm font-medium">{{ authStore.user?.username || 'User' }}</p>
          <p class="truncate text-xs text-vether-text-secondary">{{ authStore.user?.email || '' }}</p>
        </div>
        <button
          type="button"
          class="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-vether-text-secondary transition-colors hover:bg-vether-danger/20 hover:text-vether-danger"
          :title="t('nav.logout')"
          :aria-label="t('nav.logout')"
          @click="handleLogout"
        >
          <svg class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
          </svg>
        </button>
      </div>

      <button
        type="button"
        class="mt-2 hidden w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-vether-text-secondary transition-colors hover:bg-vether-card/50 hover:text-vether-text lg:flex"
        :class="collapsed ? 'justify-center px-0' : ''"
        :title="collapsed ? t('nav.expand') : t('nav.collapse')"
        @click="$emit('toggle-collapse')"
      >
        <svg
          class="h-4 w-4 shrink-0 transition-transform duration-300"
          :class="collapsed ? 'rotate-180' : ''"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
        >
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 19l-7-7 7-7" />
        </svg>
        <span v-if="!collapsed">{{ t('nav.collapse') }}</span>
      </button>
    </div>
  </aside>
</template>

<script setup>
import { computed, ref, onMounted, onUnmounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAuthStore } from '../../stores/auth'
import { useI18n } from '../../i18n'
import { useFocusTrap } from '../../composables/useFocusTrap'

const props = defineProps({
  collapsed: {
    type: Boolean,
    default: false
  },
  mobileOpen: {
    type: Boolean,
    default: false
  }
})

defineEmits(['close', 'toggle-collapse'])

const route = useRoute()
const router = useRouter()
const authStore = useAuthStore()
const { t } = useI18n()

const sidebarRef = ref(null)
const isDesktop = ref(true)
let desktopQuery = null

const updateDesktop = (event) => {
  isDesktop.value = event.matches
}

const sidebarHidden = computed(() => !props.mobileOpen && !isDesktop.value)
const drawerOpen = computed(() => props.mobileOpen && !isDesktop.value)

useFocusTrap(sidebarRef, drawerOpen)

onMounted(() => {
  desktopQuery = window.matchMedia('(min-width: 1024px)')
  isDesktop.value = desktopQuery.matches
  desktopQuery.addEventListener('change', updateDesktop)
})

onUnmounted(() => {
  desktopQuery?.removeEventListener('change', updateDesktop)
})

const isActive = (path) => route.path === path

const userInitial = computed(() => {
  return authStore.user?.username?.charAt(0).toUpperCase() || 'U'
})

const handleLogout = () => {
  authStore.logout()
  router.push('/login')
}

const navItems = [
  {
    path: '/',
    labelKey: 'nav.dashboard',
    icon: {
      template: `<svg fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" /></svg>`
    }
  },
  {
    path: '/statistics',
    labelKey: 'nav.statistics',
    icon: {
      template: `<svg fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" /></svg>`
    }
  },
  {
    path: '/trading-system',
    labelKey: 'nav.tradingSystem',
    icon: {
      template: `<svg fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" /></svg>`
    }
  },
  {
    path: '/journal',
    labelKey: 'nav.journal',
    icon: {
      template: `<svg fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" /></svg>`
    }
  },
  {
    path: '/skills',
    labelKey: 'nav.skills',
    icon: {
      template: `<svg fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" /></svg>`
    }
  },
  {
    path: '/notes',
    labelKey: 'nav.notes',
    icon: {
      template: `<svg fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg>`
    }
  },
  {
    path: '/profile',
    labelKey: 'nav.profile',
    icon: {
      template: `<svg fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" /></svg>`
    }
  }
]
</script>
