import axios from 'axios'
import { clearStoredToken, getStoredToken } from '../utils/storage'

const API_BASE_URL = '/api'
const UNAUTHORIZED_STATUS = 401
const LOGIN_PATH = '/login'

const PUBLIC_AUTH_PATHS = [
  '/auth/login',
  '/auth/register',
  '/auth/forgot-password',
  '/auth/reset-password',
]

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
})

const attachToken = (config) => {
  const token = getStoredToken()
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
}

const rejectError = (error) => Promise.reject(error)

const handleUnauthorized = (error) => {
  const status = error.response?.status
  const url = error.config?.url || ''
  const isPublicAuth = PUBLIC_AUTH_PATHS.some((path) => url.startsWith(path))

  if (status === UNAUTHORIZED_STATUS && !isPublicAuth) {
    clearStoredToken()
    if (window.location.pathname !== LOGIN_PATH) {
      window.location.href = LOGIN_PATH
    }
  }
  return Promise.reject(error)
}

api.interceptors.request.use(attachToken, rejectError)
api.interceptors.response.use((response) => response, handleUnauthorized)

export default api
