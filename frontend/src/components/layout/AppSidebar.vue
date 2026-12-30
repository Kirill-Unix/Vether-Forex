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
        <svg class="h-5 w-5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" :d="item.iconPath" />
        </svg>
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
          <p class="truncate text-sm font-medium">{{ displayName }}</p>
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
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAuthStore } from '../../stores/auth'
import { useI18n } from '../../i18n'
import { NAV_ITEMS } from '../../navigation'
import { useFocusTrap } from '../../composables/useFocusTrap'

const props = defineProps({
  collapsed: {
    type: Boolean,
    default: false,
  },
  mobileOpen: {
    type: Boolean,
    default: false,
  },
})

const emit = defineEmits(['close', 'toggle-collapse'])

const DESKTOP_QUERY = '(min-width: 1024px)'

const route = useRoute()
const router = useRouter()
const authStore = useAuthStore()
const { t } = useI18n()

const sidebarRef = ref(null)
const isDesktop = ref(true)
let desktopQuery = null

const sidebarHidden = computed(() => !props.mobileOpen && !isDesktop.value)
const drawerOpen = computed(() => props.mobileOpen && !isDesktop.value)
const userInitial = computed(() => authStore.user?.username?.charAt(0).toUpperCase() || 'U')
const displayName = computed(() => authStore.user?.username || 'User')
const navItems = NAV_ITEMS

useFocusTrap(sidebarRef, drawerOpen, () => emit('close'))

const updateDesktop = (event) => {
  isDesktop.value = event.matches
}

onMounted(() => {
  desktopQuery = window.matchMedia(DESKTOP_QUERY)
  isDesktop.value = desktopQuery.matches
  desktopQuery.addEventListener('change', updateDesktop)
})

onUnmounted(() => {
  desktopQuery?.removeEventListener('change', updateDesktop)
})

const isActive = (path) => route.path === path

const handleLogout = () => {
  authStore.logout()
  router.push('/login')
}
</script>
