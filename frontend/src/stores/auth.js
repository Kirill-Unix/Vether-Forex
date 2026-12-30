import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import api from '../api'
import { clearStoredToken, getStoredToken, storeToken } from '../utils/storage'

const UNAUTHORIZED_STATUS = 401

export const useAuthStore = defineStore('auth', () => {
  const user = ref(null)
  const token = ref(getStoredToken() || null)
  const isLoading = ref(false)

  const isAuthenticated = computed(() => Boolean(token.value))

  const saveToken = (value) => {
    token.value = value
    storeToken(value)
  }

  const login = async (username, password) => {
    isLoading.value = true
    try {
      const formData = new FormData()
      formData.append('username', username)
      formData.append('password', password)

      const response = await api.post('/auth/login', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      saveToken(response.data.access_token)
      await fetchUser()
      return true
    } finally {
      isLoading.value = false
    }
  }

  const register = async (email, username, password) => {
    isLoading.value = true
    try {
      await api.post('/auth/register', { email, username, password })
      return await login(username, password)
    } finally {
      isLoading.value = false
    }
  }

  const changePassword = async (currentPassword, newPassword) => {
    const response = await api.post('/auth/change-password', {
      current_password: currentPassword,
      new_password: newPassword,
    })
    if (response.data?.access_token) {
      saveToken(response.data.access_token)
    }
    return response.data
  }

  const logout = () => {
    token.value = null
    user.value = null
    clearStoredToken()
  }

  const fetchUser = async () => {
    try {
      const response = await api.get('/auth/me')
      user.value = response.data
    } catch (error) {
      if (error?.response?.status === UNAUTHORIZED_STATUS) {
        logout()
      }
    }
  }

  return {
    user,
    token,
    isLoading,
    isAuthenticated,
    login,
    register,
    changePassword,
    fetchUser,
    logout,
  }
})
