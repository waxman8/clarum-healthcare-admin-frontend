import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import axios from 'axios'
import api from '@/utils/api'
import { useBrandingStore } from '@/stores/branding'

export const useAuthStore = defineStore('auth', () => {
  const user = ref(null)
  const loading = ref(false)
  const error = ref(null)
  const currentRole = ref(localStorage.getItem('current_role') || null)

  // Temporary state held between login and scheme selection for TPA users
  const pendingSchemes = ref([])
  const preAuthToken = ref(null)

  const isAuthenticated = computed(() => !!user.value)
  const userRole = computed(() => currentRole.value || null)
  const isMultiScheme = computed(() => (user.value?.available_schemes?.length ?? 0) > 1)

  function normalizeRole(role) {
    if (!role) return null
    const normalized = String(role).trim().toLowerCase()
    const legacyToCurrent = {
      claims_processor: 'claims_officer',
      call_centre_agent: 'member_support',
      finance_officer: 'reporting_officer',
    }
    return legacyToCurrent[normalized] || normalized
  }

  function inferRoleFromEmail(email) {
    const localPart = String(email || '').split('@')[0]?.trim().toLowerCase()
    const localPartAliases = {
      superadmin: 'super_admin',
      schemeadmin: 'scheme_admin',
      disputesofficer: 'disputes_officer',
      claimsprocessor: 'claims_processor',
      claimsofficer: 'claims_officer',
      callcentreagent: 'call_centre_agent',
      membersupport: 'member_support',
      authorisationofficer: 'authorisation_officer',
      financeofficer: 'finance_officer',
      reportingofficer: 'reporting_officer',
    }

    if (localPartAliases[localPart]) {
      return normalizeRole(localPartAliases[localPart])
    }

    const knownRoles = new Set([
      'super_admin',
      'scheme_admin',
      'disputes_officer',
      'claims_officer',
      'claims_processor',
      'member_support',
      'call_centre_agent',
      'authorisation_officer',
      'reporting_officer',
      'finance_officer',
    ])
    return knownRoles.has(localPart) ? localPart : null
  }

  function persistRole(role) {
    const normalized = normalizeRole(role)
    currentRole.value = normalized
    if (normalized) {
      localStorage.setItem('current_role', normalized)
    } else {
      localStorage.removeItem('current_role')
    }
  }

  function extractRoleFromToken(token) {
    if (!token) return null
    try {
      const payloadBase64 = token.split('.')[1]
      if (!payloadBase64) return null
      const payload = JSON.parse(atob(payloadBase64.replace(/-/g, '+').replace(/_/g, '/')))
      return normalizeRole(payload.role || payload.user_role || payload.userRole)
    } catch {
      return null
    }
  }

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

      localStorage.setItem('access_token', response.data.access_token)
      localStorage.setItem('refresh_token', response.data.refresh_token)
      persistRole(response.data.role || extractRoleFromToken(response.data.access_token) || inferRoleFromEmail(email))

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
      localStorage.setItem('access_token', response.data.access_token)
      localStorage.setItem('refresh_token', response.data.refresh_token)
      const selectedScheme = pendingSchemes.value.find((scheme) => scheme.id === schemeId)
      persistRole(selectedScheme?.role || response.data.role || extractRoleFromToken(response.data.access_token))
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
      localStorage.setItem('access_token', response.data.access_token)
      localStorage.setItem('refresh_token', response.data.refresh_token)
      const switchedScheme = user.value?.available_schemes?.find((scheme) => scheme.id === schemeId)
      persistRole(switchedScheme?.role || response.data.role || extractRoleFromToken(response.data.access_token))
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
      const payload = response.data || {}
      const role = normalizeRole(
        payload.role
        || currentRole.value
        || extractRoleFromToken(localStorage.getItem('access_token'))
        || inferRoleFromEmail(payload.email)
      )
      persistRole(role)
      user.value = { ...payload, role }
      // Apply scheme branding whenever user context is established
      const branding = useBrandingStore()
      await branding.loadFromScheme()
    } catch {
      logout()
    }
  }

  function logout() {
    user.value = null
    preAuthToken.value = null
    pendingSchemes.value = []
    localStorage.removeItem('access_token')
    localStorage.removeItem('refresh_token')
    localStorage.removeItem('current_role')
    currentRole.value = null
  }

  async function init() {
    const token = localStorage.getItem('access_token')
    if (token) {
      persistRole(currentRole.value || extractRoleFromToken(token))
      await fetchMe()
    }
  }

  function canAccess(roles) {
    if (!user.value) return false
    if (!roles || roles.length === 0) return true
    const role = normalizeRole(userRole.value)
    return roles.map((allowedRole) => normalizeRole(allowedRole)).includes(role)
  }

  return {
    user, loading, error, isAuthenticated, userRole, isMultiScheme,
    pendingSchemes, preAuthToken,
    login, selectScheme, switchScheme, logout, init, fetchMe, canAccess,
  }
})
