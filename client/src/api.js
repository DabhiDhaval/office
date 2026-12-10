import axios from 'axios'

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api'
})

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('mansi_token')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('mansi_token')
      localStorage.removeItem('mansi_user')
      window.dispatchEvent(new Event('mansi:unauthorized'))
    }
    return Promise.reject(error)
  }
)

export function errorMessage(error) {
  return error.response?.data?.message || error.message || 'Something went wrong'
}
