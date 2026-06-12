import api from './api.js';

export const odApi = {
  apply: (data) => api.post('/od/apply', data),
  list: (params) => api.get('/od', { params }),
  approve: (id, data) => api.post(`/od/approve/${id}`, data)
};
