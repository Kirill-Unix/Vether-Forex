import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import api from '../api'

export const useAuthStore = defineStore('auth', () => {
  const user = ref(null)
  const token = ref(localStorage.getItem('token') || null)
  const isLoading = ref(false)

  const isAuthenticated = computed(() => !!token.value)

  const login = async (username, password) => {
    isLoading.value = true
    try {
      const formData = new FormData()
      formData.append('username', username)
      formData.append('password', password)
      
      const response = await api.post('/auth/login', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      })
      
      token.value = response.data.access_token
      localStorage.setItem('token', response.data.access_token)
      
      await fetchUser()
      return true
    } catch (error) {
      throw error
    } finally {
      isLoading.value = false
    }
  }

  const register = async (email, username, password) => {
    isLoading.value = true
    try {
      await api.post('/auth/register', { email, username, password })
      return await login(username, password)
    } catch (error) {
      throw error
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
      token.value = response.data.access_token
      localStorage.setItem('token', response.data.access_token)
    }
    return response.data
  }

  const fetchUser = async () => {
    try {
      const response = await api.get('/auth/me')
      user.value = response.data
    } catch (error) {
      if (error?.response?.status === 401) {
        logout()
      }
    }
  }

  const logout = () => {
    token.value = null
    user.value = null
    localStorage.removeItem('token')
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
    logout
  }
})
