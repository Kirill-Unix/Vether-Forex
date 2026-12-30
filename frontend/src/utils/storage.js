const TOKEN_KEY = 'token'
const SIDEBAR_COLLAPSED_KEY = 'vether_sidebar_collapsed'

export const getStoredToken = () => localStorage.getItem(TOKEN_KEY)

export const storeToken = (token) => localStorage.setItem(TOKEN_KEY, token)

export const clearStoredToken = () => localStorage.removeItem(TOKEN_KEY)

export const getSidebarCollapsed = () => localStorage.getItem(SIDEBAR_COLLAPSED_KEY) === '1'

export const storeSidebarCollapsed = (collapsed) =>
  localStorage.setItem(SIDEBAR_COLLAPSED_KEY, collapsed ? '1' : '0')
