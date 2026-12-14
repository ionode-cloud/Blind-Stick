import axios from 'axios';

function normalizeBaseUrl(rawUrl) {
  return String(rawUrl || '')
    .trim()
    .replace(/\/+$/, '')
    .replace(/\/api$/, '');
}

const API_BASE_URL = normalizeBaseUrl(import.meta.env.VITE_API_URL);

const api = axios.create({
  baseURL: `${API_BASE_URL}/api`,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
});

export const sensorService = {
  getSensors: (params = {}) => api.get('/data', { params }).then((res) => res.data),
  getAllSensors: (params = {}) =>
    api.get('/data', { params: { ...params, all: 'true' } }).then((res) => res.data),
  getLatest: () => api.get('/data/latest').then((res) => res.data),
  getById: (id) => api.get(`/data/${id}`).then((res) => res.data),
  create: (payload) => api.post('/data', payload).then((res) => res.data),
  update: (id, payload) => api.put(`/data/${id}`, payload).then((res) => res.data),
  remove: (id) => api.delete(`/data/${id}`).then((res) => res.data),
};

export const alertService = {
  getAlerts: (params = {}) => api.get('/alerts', { params }).then((res) => res.data),
  acknowledge: (id) => api.patch(`/alerts/${id}/acknowledge`).then((res) => res.data),
};

export default api;
