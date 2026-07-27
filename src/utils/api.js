import axios from 'axios'
import router from '@/router'

const api = axios.create({
  baseURL: '/api/v1',
  headers: {
    'Content-Type': 'application/json',
  },
})

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('access_token')
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config
    if (error.response?.status === 401 && originalRequest) {
      const isRefreshCall = originalRequest.url?.includes('/auth/refresh')
      if (originalRequest._retry || isRefreshCall) {
        localStorage.removeItem('access_token')
        localStorage.removeItem('refresh_token')
        if (router.currentRoute.value.path !== '/login') {
          router.push('/login')
        }
        return Promise.reject(error)
      }

      const refreshToken = localStorage.getItem('refresh_token')
      if (!refreshToken) {
        localStorage.removeItem('access_token')
        localStorage.removeItem('refresh_token')
        if (router.currentRoute.value.path !== '/login') {
          router.push('/login')
        }
        return Promise.reject(error)
      }

      originalRequest._retry = true
      try {
        const response = await axios.post('/api/v1/auth/refresh', {
          refresh_token: refreshToken,
        })
        localStorage.setItem('access_token', response.data.access_token)
        localStorage.setItem('refresh_token', response.data.refresh_token)
        originalRequest.headers.Authorization = `Bearer ${response.data.access_token}`
        return api.request(originalRequest)
      } catch {
        localStorage.removeItem('access_token')
        localStorage.removeItem('refresh_token')
        if (router.currentRoute.value.path !== '/login') {
          router.push('/login')
        }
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
  }
  return classes[status] || 'badge-pending'
}
