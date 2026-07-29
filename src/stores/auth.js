import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import axios from 'axios'
import api from '@/utils/api'
import { useBrandingStore } from '@/stores/branding'

export const useAuthStore = defineStore('auth', () => {
  const user = ref(null)
  const loading = ref(false)
  const error = ref(null)

  // Temporary state held between login and scheme selection for TPA users
  const pendingSchemes = ref([])
  const preAuthToken = ref(null)

  const isAuthenticated = computed(() => !!user.value)
  const userRole = computed(() => user.value?.role)
  const isMultiScheme = computed(() => (user.value?.available_schemes?.length ?? 0) > 1)

  async function login(email, password) {
    loading.value = true
    error.value = null
    try {
      const formData = new URLSearchParams()
      formData.append('username', email)
      formData.append('password', password)

      const response = await axios.post('/api/v1/auth/login', formData, {
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      })

      if (response.data.requires_scheme_selection) {
        pendingSchemes.value = response.data.schemes
        preAuthToken.value = response.data.pre_auth_token
        return { requiresSchemeSelection: true, schemes: response.data.schemes }
      }

      sessionStorage.setItem('access_token', response.data.access_token)
      sessionStorage.setItem('refresh_token', response.data.refresh_token)

      await fetchMe()
      return true
    } catch (err) {
      error.value = err.response?.data?.detail || 'Login failed'
      return false
    } finally {
      loading.value = false
    }
  }

  async function selectScheme(schemeId) {
    loading.value = true
    error.value = null
    try {
      const response = await axios.post(
        '/api/v1/auth/select-scheme',
        { scheme_id: schemeId },
        { headers: { Authorization: `Bearer ${preAuthToken.value}` } },
      )
      sessionStorage.setItem('access_token', response.data.access_token)
      sessionStorage.setItem('refresh_token', response.data.refresh_token)
      preAuthToken.value = null
      pendingSchemes.value = []
      await fetchMe()
      return true
    } catch (err) {
      error.value = err.response?.data?.detail || 'Failed to select scheme'
      return false
    } finally {
      loading.value = false
    }
  }

  async function switchScheme(schemeId) {
    loading.value = true
    error.value = null
    try {
      const response = await api.post('/auth/switch-scheme', { scheme_id: schemeId })
      sessionStorage.setItem('access_token', response.data.access_token)
      sessionStorage.setItem('refresh_token', response.data.refresh_token)
      await fetchMe()
      return true
    } catch (err) {
      error.value = err.response?.data?.detail || 'Failed to switch scheme'
      return false
    } finally {
      loading.value = false
    }
  }

  async function fetchMe() {
    try {
      const response = await api.get('/auth/me')
      user.value = response.data
      // Apply scheme branding whenever user context is established
      const branding = useBrandingStore()
      await branding.loadFromScheme()
    } catch {
      logout()
    }
  }

  async function logout() {
    try {
      await api.post('/auth/logout')
    } catch {
      // Ignore errors on logout
    } finally {
      user.value = null
      preAuthToken.value = null
      pendingSchemes.value = []
      sessionStorage.removeItem('access_token')
      sessionStorage.removeItem('refresh_token')
    }
  }

  async function init() {
    const token = sessionStorage.getItem('access_token')
    if (token) {
      await fetchMe()
    }
  }

  function canAccess(roles) {
    if (!user.value) return false
    if (!roles || roles.length === 0) return true
    return roles.includes(user.value.role)
  }

  return {
    user, loading, error, isAuthenticated, userRole, isMultiScheme,
    pendingSchemes, preAuthToken,
    login, selectScheme, switchScheme, logout, init, fetchMe, canAccess,
  }
})
