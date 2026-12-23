import axios from 'axios'
import { supabase } from './supabase'

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000',
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 20000,
})

api.interceptors.request.use(async (config) => {
  if (!supabase) {
    throw new Error('Authentication service is not configured.')
  }

  const { data, error } = await supabase.auth.getSession()

  if (error) {
    throw error
  }

  const accessToken = data.session?.access_token

  if (!accessToken) {
    throw new Error('Your session has expired. Please sign in again.')
  }

  config.headers = config.headers || {}
  config.headers.Authorization = `Bearer ${accessToken}`

  return config
})

export async function listHistory({ search = '', limit = 20, offset = 0 } = {}) {
  const response = await api.get('/api/v1/history', {
    params: {
      search: search.trim() || undefined,
      limit,
      offset,
    },
  })

  return response.data
}

export async function getHistory(conversationId) {
  const response = await api.get(
    `/api/v1/history/${encodeURIComponent(conversationId)}`,
  )

  return response.data
}

export async function deleteHistory(conversationId) {
  const response = await api.delete(
    `/api/v1/history/${encodeURIComponent(conversationId)}`,
  )

  return response.data
}

export default api
export async function analyzePrivacy(text) {
  const response = await api.post('/api/v1/privacy/analyze', { text })
  return response.data
}
