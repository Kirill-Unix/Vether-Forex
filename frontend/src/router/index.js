import { createRouter, createWebHistory } from 'vue-router'
import { clearStoredToken, getStoredToken } from '../utils/storage'

const routes = [
  {
    path: '/logout',
    name: 'Logout',
    redirect: () => {
      clearStoredToken()
      return { path: '/login', query: { mode: 'register' } }
    },
  },
  {
    path: '/login',
    name: 'Login',
    component: () => import('../views/LoginView.vue'),
    meta: { requiresAuth: false },
  },
  {
    path: '/',
    name: 'Dashboard',
    component: () => import('../views/DashboardView.vue'),
    meta: { requiresAuth: true },
  },
  {
    path: '/statistics',
    name: 'Statistics',
    component: () => import('../views/StatisticsView.vue'),
    meta: { requiresAuth: true },
  },
  {
    path: '/trading-system',
    name: 'TradingSystem',
    component: () => import('../views/TradingSystemView.vue'),
    meta: { requiresAuth: true },
  },
  {
    path: '/journal',
    name: 'Journal',
    component: () => import('../views/JournalView.vue'),
    meta: { requiresAuth: true },
  },
  {
    path: '/skills',
    name: 'Skills',
    component: () => import('../views/SkillsView.vue'),
    meta: { requiresAuth: true },
  },
  {
    path: '/notes',
    name: 'Notes',
    component: () => import('../views/NotesView.vue'),
    meta: { requiresAuth: true },
  },
  {
    path: '/profile',
    name: 'Profile',
    component: () => import('../views/ProfileView.vue'),
    meta: { requiresAuth: true },
  },
  {
    path: '/:pathMatch(.*)*',
    name: 'NotFound',
    component: () => import('../views/NotFoundView.vue'),
    meta: { requiresAuth: false },
  },
]

const router = createRouter({
  history: createWebHistory(),
  routes,
})

const resolveNavigationTarget = (to, hasToken) => {
  if (to.meta.requiresAuth && !hasToken) return '/login'
  if (to.name === 'Login' && hasToken) return '/'
  return true
}

router.beforeEach((to) => resolveNavigationTarget(to, Boolean(getStoredToken())))

export default router
