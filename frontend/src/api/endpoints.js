import apiClient from './client';

export const authAPI = {
  register: (data) => apiClient.post('/auth/register', data),
  login: (data) => apiClient.post('/auth/login', data),
  me: () => apiClient.get('/auth/me'),
  requestPasswordReset: (email) => apiClient.post('/auth/password-reset/request', { email }),
  confirmPasswordReset: (data) => apiClient.post('/auth/password-reset/confirm', data),
  changePassword: (data) => apiClient.post('/auth/change-password', data),
};

export const usersAPI = {
  getProfile: () => apiClient.get('/users/me'),
  updateProfile: (data) => apiClient.patch('/users/me', data),
  listUsers: (params) => apiClient.get('/users', { params }),
  adminUpdateUser: (id, data) => apiClient.patch(`/users/${id}`, data),
};

export const categoriesAPI = {
  list: () => apiClient.get('/categories'),
  create: (data) => apiClient.post('/categories', data),
  update: (id, data) => apiClient.patch(`/categories/${id}`, data),
  remove: (id) => apiClient.delete(`/categories/${id}`),
};

export const itemsAPI = {
  browse: (params) => apiClient.get('/items/browse', { params }),
  listLost: (params) => apiClient.get('/lost-items', { params }),
  getLost: (id) => apiClient.get(`/lost-items/${id}`),
  createLost: (data) => apiClient.post('/lost-items', data),
  updateLost: (id, data) => apiClient.patch(`/lost-items/${id}`, data),
  deleteLost: (id) => apiClient.delete(`/lost-items/${id}`),
  uploadLostImage: (id, file, isPrimary = true) => {
    const form = new FormData();
    form.append('file', file);
    form.append('is_primary', String(isPrimary));
    return apiClient.post(`/lost-items/${id}/images`, form, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },
  listFound: (params) => apiClient.get('/found-items', { params }),
  getFound: (id) => apiClient.get(`/found-items/${id}`),
  createFound: (data) => apiClient.post('/found-items', data),
  updateFound: (id, data) => apiClient.patch(`/found-items/${id}`, data),
  deleteFound: (id) => apiClient.delete(`/found-items/${id}`),
  uploadFoundImage: (id, file, isPrimary = true) => {
    const form = new FormData();
    form.append('file', file);
    form.append('is_primary', String(isPrimary));
    return apiClient.post(`/found-items/${id}/images`, form, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },
};

export const matchesAPI = {
  list: (params) => apiClient.get('/matches', { params }),
  getWeights: () => apiClient.get('/matches/weights'),
  updateWeights: (data) => apiClient.put('/matches/weights', data),
  recompute: () => apiClient.post('/matches/recompute'),
  evaluate: (threshold = 45) => apiClient.get('/matches/evaluate', { params: { threshold } }),
  updateStatus: (id, newStatus) =>
    apiClient.patch(`/matches/${id}/status`, null, { params: { new_status: newStatus } }),
};

export const claimsAPI = {
  list: (params) => apiClient.get('/claims', { params }),
  get: (id) => apiClient.get(`/claims/${id}`),
  create: (data) => apiClient.post('/claims', data),
  uploadProof: (claimId, file) => {
    const form = new FormData();
    form.append('file', file);
    return apiClient.post(`/claims/${claimId}/proof-image`, form, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },
  review: (claimId, data) => apiClient.post(`/claims/${claimId}/review`, data),
};

export const notificationsAPI = {
  list: (params) => apiClient.get('/notifications', { params }),
  unreadCount: () => apiClient.get('/notifications/unread-count'),
  markRead: (id) => apiClient.patch(`/notifications/${id}/read`),
  markAllRead: () => apiClient.post('/notifications/read-all'),
};

export const adminAPI = {
  stats: () => apiClient.get('/admin/stats'),
  reports: (params) => apiClient.get('/admin/reports', { params }),
  moderateReport: (type, id, data) => apiClient.patch(`/admin/reports/${type}/${id}/moderate`, data),
  auditLogs: (limit = 100) => apiClient.get('/admin/audit-logs', { params: { limit } }),
  exportCsvUrl: () => `${apiClient.defaults.baseURL}/admin/reports/export`,
};
