import axios from 'axios';

const API_BASE_URL = (import.meta.env.VITE_API_URL || '/api').replace(/\/$/, '');

export const api = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
  headers: { 'Content-Type': 'application/json' },
});

let refreshPromise = null;

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const original = error.config || {};
    const status = error.response?.status;
    const url = original.url || '';
    const isAuthRoute = url.includes('/auth/login') || url.includes('/auth/register') || url.includes('/auth/refresh') || url.includes('/auth/logout') || url.includes('/auth/verify-email') || url.includes('/auth/forgot-password') || url.includes('/auth/reset-password');
    if (status === 401 && !original._retry && !isAuthRoute && !original.skipAuthRefresh) {
      original._retry = true;
      try {
        refreshPromise = refreshPromise || api.post('/auth/refresh');
        await refreshPromise;
        refreshPromise = null;
        return api(original);
      } catch (refreshError) {
        refreshPromise = null;
        return Promise.reject(refreshError);
      }
    }
    return Promise.reject(error);
  },
);

export const getErrorMessage = (error, fallback = 'Something went wrong. Please try again.') =>
  error?.response?.data?.message || error?.message || fallback;

export const authApi = {
  register: (payload) => api.post('/auth/register', payload),
  login: (payload) => api.post('/auth/login', payload),
  logout: () => api.post('/auth/logout'),
  refresh: () => api.post('/auth/refresh'),
  me: (config = {}) => api.get('/auth/me', config),
  verifyEmail: (token) => api.get('/auth/verify-email', { params: { token } }),
  resendVerification: (email) => api.post('/auth/resend-verification', { email }),
  forgotPassword: (email) => api.post('/auth/forgot-password', { email }),
  resetPassword: (payload) => api.post('/auth/reset-password', payload),
};

export const testsApi = {
  generate: (formData) => api.post('/tests/generate', formData, { headers: { 'Content-Type': 'multipart/form-data' } }),
  list: (params) => api.get('/tests', { params }),
  get: (id) => api.get(`/tests/${id}`),
  remove: (id) => api.delete(`/tests/${id}`),
};

export const attemptsApi = {
  submit: (testId, answers) => api.post(`/attempts/${testId}/submit`, { answers }),
  list: (params) => api.get('/attempts', { params }),
  get: (id) => api.get(`/attempts/${id}`),
};

export const usersApi = {
  profile: () => api.get('/users/profile'),
  updateProfile: (payload) => api.patch('/users/profile', payload),
  dashboard: () => api.get('/users/dashboard'),
};
