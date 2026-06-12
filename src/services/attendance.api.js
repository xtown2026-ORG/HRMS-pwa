import api from './api';

export const authApi = {
  // attendance auth (separate table)
  login: (credentials) => api.post('/auth/login', credentials),
  register: (data) => api.post('/auth/register', data),
  getProfile: () => api.get('/auth/profile'),
};

export const employeesApi = {
  list: (params = {}) => api.get('/employees', { params }),
  listDeviceRaw: () => api.get('/employees/device-raw'),
  listDeviceProcessed: () => api.get('/employees/device-processed'),
  stats: () => api.get('/employees/stats'),
  create: (data) => {
    const isFormData = data instanceof FormData;
    return api.post('/employees', data, isFormData ? { headers: { 'Content-Type': 'multipart/form-data' } } : {});
  },
  update: (id, data) => {
    const isFormData = data instanceof FormData;
    return api.put(`/employees/${id}`, data, isFormData ? { headers: { 'Content-Type': 'multipart/form-data' } } : {});
  },
  remove: (id) => api.delete(`/employees/${id}`),
  restore: (id) => api.post(`/employees/${id}/restore`),
  removeMachine: (code) => api.delete(`/employees/machine/${code}`),
  updateStatus: (id, data) => api.patch(`/employees/${id}/status`, data),
  convertMachineEmployee: (data) => api.post('/employees/convert', data),
  bulkUpdateStatus: (ids, status) => api.patch('/employees/bulk-status', { ids, status }),
  getNextCode: () => api.get('/employees/next-code'),
  bulkImport: (formData) =>
    api.post('/employees/bulk', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),
  resign: (id, data) => api.post(`/employees/${id}/resign`, data),
  listResigned: () => api.get('/employees/resigned'),
};

export const usersApi = {
  resetPassword: (id, data) => api.post(`/users/${id}/reset-password`, data),
};

export const attendanceApi = {
  markAttendance: (data) => api.post('/attendance/mark', data),
  syncBiometric: (data) =>
    data
      ? api.post('/attendance/sync-biometric', data)
      : api.post('/attendance/sync-biometric-db'),
  getAttendance: (params) => api.get('/attendance', { params }),
  getReport: (params) => api.get('/attendance/report', { params }),
  saveBulk: (data) => api.post('/attendance', data),
  getUpdateAttendance: (id, data) => api.put(`/attendance/${id}`, data),
};

export const unitApi = {
  getUnits: () => api.get('/units'),
  createUnit: (data) => api.post('/units', data),
  updateUnit: (id, data) => api.put(`/units/${id}`, data),
  updateUnitStatus: (id, data) => api.patch(`/units/${id}/status`, data),
  deleteUnit: (id) => api.delete(`/units/${id}`),
  transferUser: (data) => api.post('/unit-transfer', data),
};

export const branchApi = {
  getBranches: () => api.get('/master/branches'),
  createBranch: (data) => api.post('/master/branches', data),
  updateBranch: (id, data) => api.put(`/master/branches/${id}`, data),
  updateBranchStatus: (id, data) => api.patch(`/master/branches/${id}/status`, data),
  deleteBranch: (id) => api.delete(`/master/branches/${id}`),
};

export const masterApi = {
  getMasterData: () => api.get('/master'),
};

export const leaveApi = {
  apply: (data) => api.post('/leaves/apply', data),
  my: () => api.get('/leaves/my'),
  list: (params = {}) => api.get('/leaves', { params }),
  approve: (id) => api.put(`/leaves/${id}/approve`),
  reject: (id) => api.put(`/leaves/${id}/reject`),
};

export const shiftTypesApi = {
  list: () => api.get('/shift-types'),
  create: (data) => api.post('/shift-types', data),
  update: (id, data) => api.put(`/shift-types/${id}`, data),
  updateStatus: (id, data) => api.patch(`/shift-types/${id}/status`, data),
  remove: (id) => api.delete(`/shift-types/${id}`),
};

export const deviceApi = {
  getDevices: (params = {}) => api.get('/devices', { params }),
  createDevice: (data, params = {}) => api.post('/devices', data, { params }),
  updateDevice: (id, data, params = {}) => api.put(`/devices/${id}`, data, { params }),
  deleteDevice: (id, params = {}) => api.delete(`/devices/${id}`, { params }),
  testConnection: (id, params = {}) => api.get(`/devices/${id}/test-connection`, { params }),
};

export const integrationsApi = {
  get: (params = {}) => api.get('/integrations', { params }),
  save: (data, params = {}) => api.put('/integrations', data, { params }),
  test: (data, params = {}) => api.post('/integrations/test', data, { params }),
  reset: (params = {}) => api.delete('/integrations', { params }),
};

export const payrollApi = {
  publishPayroll: (data) => api.post('/payroll/publish', data),
  getMyPayslips: () => api.get('/payroll/my'),
};

export default api;
