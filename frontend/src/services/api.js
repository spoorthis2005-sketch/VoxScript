
import axios from 'axios'

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'https://voxscript-backend-9xig.onrender.com',
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 15000,
})

export const transcriptionApi = {
  list: (params) =>
    api.get('/api/transcriptions', { params }).then((r) => r.data),

  get: (id) =>
    api.get(`/api/transcriptions/${id}`).then((r) => r.data),

  create: (data) =>
    api.post('/api/transcriptions', data).then((r) => r.data),

  update: (id, data) =>
    api.put(`/api/transcriptions/${id}`, data).then((r) => r.data),

  delete: (id) =>
    api.delete(`/api/transcriptions/${id}`),

  stats: () =>
    api.get('/api/stats').then((r) => r.data),
}

export const ttsApi = {
  generate: (data) =>
    api.post('/api/tts/generate', data, {
      responseType: 'blob',
      timeout: 120000,
    }),
}
