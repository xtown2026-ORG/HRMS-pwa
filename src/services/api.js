import axios from 'axios';
import { clearStoredAuth } from '../utils/storage';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3002/api';

const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

/**
 * Request Interceptor: Automatically attach Authorization header if token exists.
 * This ensures all protected modules (Attendance, Employees, etc.) work without manual header injection.
 */
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    // Don't attach existing/stale tokens when calling auth endpoints (login/register)
    // to avoid sending an invalid Authorization header that may trigger a 401
    // and clear the session before login completes.
    const url = String(config.url || '').toLowerCase();
    const isAuthCall = url.includes('/auth/login') || url.includes('/auth/register');
    if (token && !isAuthCall) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

/**
 * Response Interceptor: Handle authentication failures (401) globally.
 * ONLY log out if the error is a 401 Unauthorized, specifically indicating an invalid/expired token.
 */
api.interceptors.response.use(
  (response) => {
    // Phase 4: Strict Mode - Throw error if success is explicitly false
    if (response.data && response.data.success === false) {
      const error = new Error(response.data.message || 'Operation failed');
      error.response = response;
      throw error;
    }
    return response;
  },
  (error) => {
    // Requirement: Do NOT clear token on every error, only 401
    if (error?.response?.status === 401) {
      console.warn("Unauthorized access detected. Clearing session.");
      clearStoredAuth();
      
      // Force redirect to login if not already there to break any React loops
      if (typeof window !== 'undefined' && window.location.pathname !== '/login') {
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

export default api;
