import axios from 'axios'
import router from '@/router'

const portalApi = axios.create({
  baseURL: '/api/v1/portal',
  headers: {
    'Content-Type': 'application/json',
  },
})

portalApi.interceptors.request.use((config) => {
  const token = sessionStorage.getItem('portal_token')
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

portalApi.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      sessionStorage.removeItem('portal_token')
      router.push('/portal/login')
    }
    return Promise.reject(error)
  }
)

export default portalApi
