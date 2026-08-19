import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:5000/api';

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: { 'Content-Type': 'application/json' },
});

apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem('timetable_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

export const api = {
  login: (email: string, password: string) => apiClient.post('/auth/login', { email, password }),
  profile: () => apiClient.get('/auth/profile'),

  list: (resource: string) => apiClient.get(`/${resource}`),
  get: (resource: string, id: number) => apiClient.get(`/${resource}/${id}`),
  create: (resource: string, payload: Record<string, unknown>) => apiClient.post(`/${resource}`, payload),
  update: (resource: string, id: number, payload: Record<string, unknown>) => apiClient.put(`/${resource}/${id}`, payload),
  remove: (resource: string, id: number) => apiClient.delete(`/${resource}/${id}`),

  generateTimetable: (clearExisting = false) => apiClient.post('/generate', { clearExisting }),
  moveTimetable: (id: number, timeSlotId: number) => apiClient.put(`/timetables/${id}/move`, { timeSlotId }),
  getTimetables: () => apiClient.get('/timetables'),
  getTimeSlots: () => apiClient.get('/timeslots'),
  getTeachers: () => apiClient.get('/teachers'),
  getSubjects: () => apiClient.get('/subjects'),
  getAssignments: () => apiClient.get('/teaching-assignments'),

  // Generic HTTP request helper for sub-resource endpoints (e.g. faculty-eligibility)
  request: (method: 'get' | 'post' | 'put' | 'delete', path: string, payload?: Record<string, unknown>) =>
    apiClient[method](path, payload),

  // Alias for remove (cleaner naming in Faculty page)
  delete: (resource: string, id: number) => apiClient.delete(`/${resource}/${id}`),
};

export default api;
