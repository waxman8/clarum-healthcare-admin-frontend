import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import axios from 'axios'
import portalApi from '@/utils/portalApi'

export const usePortalAuthStore = defineStore('portalAuth', () => {
  const member = ref(null)
  const theme = ref(null)
  const loading = ref(false)
  const error = ref(null)
  const emailSent = ref(false)

  const isAuthenticated = computed(() => !!member.value)

  async function requestMagicLink(email) {
    loading.value = true
    error.value = null
    emailSent.value = false
    try {
      const response = await axios.post('/api/v1/portal/auth/login', { email })
      emailSent.value = true
      return response.data.dev_token || true
    } catch (err) {
      const detail = err.response?.data?.detail
      if (typeof detail === 'string') {
        error.value = detail
      } else if (Array.isArray(detail) && detail.length > 0) {
        error.value = detail[0]?.msg || 'Validation error'
      } else {
        error.value = err.response?.data?.message || err.message || 'Failed to request magic link'
      }
      return false
    } finally {
      loading.value = false
    }
  }

  async function verifyMagicLink(token) {
    loading.value = true
    error.value = null
    try {
      const response = await axios.post('/api/v1/portal/auth/verify', { token })
      sessionStorage.setItem('portal_token', response.data.access_token)
      await fetchMemberProfile()
      await fetchPortalTheme()
      return true
    } catch (err) {
      const detail = err.response?.data?.detail
      if (typeof detail === 'string') {
        error.value = detail
      } else if (Array.isArray(detail) && detail.length > 0) {
        error.value = detail[0]?.msg || 'Validation error'
      } else {
        error.value = err.response?.data?.message || err.message || 'Failed to verify token'
      }
      return false
    } finally {
      loading.value = false
    }
  }

  async function fetchMemberProfile() {
    try {
      const response = await portalApi.get('/me')
      member.value = response.data
    } catch {
      logout()
    }
  }

  async function fetchPortalTheme() {
    try {
      const response = await portalApi.get('/theme')
      theme.value = response.data
    } catch {
      // Default theme fallback
      theme.value = { palette: 'sapphire' }
    }
  }

  function logout() {
    member.value = null
    theme.value = null
    sessionStorage.removeItem('portal_token')
  }

  async function init() {
    const token = sessionStorage.getItem('portal_token')
    if (token) {
      await fetchMemberProfile()
      await fetchPortalTheme()
    }
  }

  return {
    member,
    theme,
    loading,
    error,
    emailSent,
    isAuthenticated,
    requestMagicLink,
    verifyMagicLink,
    fetchMemberProfile,
    fetchPortalTheme,
    logout,
    init,
  }
})
