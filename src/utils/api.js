import axios from 'axios'
import router from '@/router'

const api = axios.create({
  baseURL: '/api/v1',
  headers: {
    'Content-Type': 'application/json',
  },
})

api.interceptors.request.use((config) => {
  const token = sessionStorage.getItem('access_token')
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    if (error.response?.status === 401) {
      const refreshToken = sessionStorage.getItem('refresh_token')
      if (refreshToken) {
        try {
          const response = await axios.post('/api/v1/auth/refresh', {
            refresh_token: refreshToken,
          })
          sessionStorage.setItem('access_token', response.data.access_token)
          sessionStorage.setItem('refresh_token', response.data.refresh_token)
          error.config.headers.Authorization = `Bearer ${response.data.access_token}`
          return api.request(error.config)
        } catch {
          sessionStorage.removeItem('access_token')
          sessionStorage.removeItem('refresh_token')
          router.push('/login')
        }
      } else {
        sessionStorage.removeItem('access_token')
        sessionStorage.removeItem('refresh_token')
        router.push('/login')
      }
    }
    return Promise.reject(error)
  }
)

export default api

export const formatCents = (cents) => {
  if (cents === null || cents === undefined) return 'R0.00'
  return `R${(cents / 100).toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ',')}`
}

export const formatDate = (dateStr) => {
  if (!dateStr) return '-'
  const d = new Date(dateStr)
  return d.toLocaleDateString('en-ZA', { day: '2-digit', month: 'short', year: 'numeric' })
}

export const statusBadgeClass = (status) => {
  const classes = {
    active: 'badge-active',
    pending: 'badge-pending',
    suspended: 'badge-suspended',
    lapsed: 'badge-lapsed',
    cancelled: 'badge-cancelled',
    approved: 'badge-approved',
    rejected: 'badge-rejected',
    partial: 'badge-partial',
    paid: 'badge-paid',
    received: 'badge-received',
    declined: 'badge-declined',
    in_adjudication: 'badge-in_adjudication',
    hold: 'badge-hold',
  }
  return classes[status] || 'badge-pending'
}

export const HOLD_REASONS = [
  { value: 'DUPLICATE_SUSPECTED', label: 'Duplicate suspected' },
  { value: 'MISSING_DOCS', label: 'Missing documents' },
  { value: 'CLINICAL_REVIEW', label: 'Clinical review' },
  { value: 'FRAUD_SUSPECTED', label: 'Fraud suspected' },
  { value: 'PROVIDER_DISPUTE', label: 'Provider dispute' },
  { value: 'OTHER', label: 'Other' },
]

export const holdReasonLabel = (value) => HOLD_REASONS.find((r) => r.value === value)?.label || value
