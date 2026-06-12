import axios from 'axios';

const emitAuthChange = () => {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new Event('authchange'));
};

export const syncAuthHeader = (token = '') => {
  if (typeof token === 'string' && token) {
    axios.defaults.headers.common.Authorization = `Bearer ${token}`;
    return;
  }

  delete axios.defaults.headers.common.Authorization;
};

export const safeJsonParse = (value, fallback = null) => {
  if (!value || typeof value !== 'string') {
    return fallback;
  }

  try {
    return JSON.parse(value);
  } catch {
    return fallback;
  }
};

export const getStorageItem = (key, fallback = null) => {
  if (!key || typeof window === 'undefined') {
    return fallback;
  }

  try {
    const value = window.localStorage.getItem(key);
    return value ?? fallback;
  } catch {
    return fallback;
  }
};

export const setStorageItem = (key, value) => {
  if (!key || typeof window === 'undefined') {
    return false;
  }

  try {
    window.localStorage.setItem(key, value);
    return true;
  } catch {
    return false;
  }
};

export const removeStorageItem = (key) => {
  if (!key || typeof window === 'undefined') {
    return false;
  }

  try {
    window.localStorage.removeItem(key);
    return true;
  } catch {
    return false;
  }
};

export const getStoredUser = () => {
  const storedUser = getStorageItem('user');
  const user = safeJsonParse(storedUser, null);
  return user && typeof user === 'object' ? user : null;
};

export const getStoredToken = () => {
  const token = getStorageItem('token', '');
  return typeof token === 'string' ? token : '';
};

export const clearStoredAuth = () => {
  removeStorageItem('token');
  removeStorageItem('user');
  syncAuthHeader('');
  emitAuthChange();
};

export const persistStoredAuth = ({ token, user } = {}) => {
  if (typeof token === 'string' && token) {
    setStorageItem('token', token);
    syncAuthHeader(token);
  } else {
    syncAuthHeader('');
  }

  if (user && typeof user === 'object') {
    setStorageItem('user', JSON.stringify(user));
  }

  emitAuthChange();
};

export const setStoredUser = (user) => {
  if (user && typeof user === 'object') {
    setStorageItem('user', JSON.stringify(user));
    emitAuthChange();
  }
};

export const clearStoredUser = () => {
  removeStorageItem('user');
  emitAuthChange();
};
