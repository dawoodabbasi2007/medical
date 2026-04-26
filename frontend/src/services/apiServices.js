import axios from 'axios'

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || '/api',
})

api.interceptors.request.use((config) => {
  try {
    const stored = localStorage.getItem('quad-solutions-auth')
    if (stored) {
      const parsed = JSON.parse(stored)
      if (parsed?.access_token) config.headers.Authorization = `Bearer ${parsed.access_token}`
    }
  } catch (_) {}
  return config
})

export const authService = {
  register: (payload) => api.post('/auth/register', payload),
  login: (payload) => api.post('/auth/login', payload),
  logout: () => api.post('/auth/logout'),
  me: () => api.get('/auth/me'),
  updateProfile: (payload) => api.patch('/auth/me', payload),
}

export const applicationService = {
  getAll: (params) => api.get('/applications', { params }),
  getById: (id) => api.get(`/applications/${id}`),
  create: (payload) => api.post('/applications', payload),
  update: (id, payload) => api.patch(`/applications/${id}`, payload),
  remove: (id) => api.delete(`/applications/${id}`),
}

export const documentService = {
  upload: (formData) => api.post('/documents/upload', formData, { headers: { 'Content-Type': 'multipart/form-data' } }),
  getDocuments: (applicationId) => api.get(`/documents/application/${applicationId}`),
  getSignedUrl: (documentId) => api.get(`/documents/${documentId}/url`),
  getDownloadUrl: (documentId) => api.get(`/documents/${documentId}/download`),
  remove: (documentId) => api.delete(`/documents/${documentId}`),
}

export const supportService = {
  submit: (payload) => api.post('/support', payload),
  myTickets: () => api.get('/support/my-tickets'),
  getTicket: (id) => api.get(`/support/${id}`),
}

export const adminService = {
  getDashboard: () => api.get('/admin/dashboard'),
  getAllApplications: (params) => api.get('/admin/applications', { params }),
  getApplicationDetail: (id) => api.get(`/admin/applications/${id}`),
  updateStatus: (id, payload) => api.patch(`/admin/applications/${id}/status`, payload),
  verifyDocument: (documentId, payload = {}) => api.patch(`/admin/documents/${documentId}/verify`, payload),
  getAllUsers: (params) => api.get('/admin/users', { params }),
  getUserDetail: (id) => api.get(`/admin/users/${id}`),
  updateUserRole: (id, payload) => api.patch(`/admin/users/${id}/role`, payload),
  toggleActive: (id) => api.patch(`/admin/users/${id}/toggle-active`),
  getAllTickets: (params) => api.get('/admin/support', { params }),
  replyToTicket: (id, payload) => api.patch(`/admin/support/${id}/reply`, payload),
  getActivityLog: (params) => api.get('/admin/activity', { params }),
}

export default api
