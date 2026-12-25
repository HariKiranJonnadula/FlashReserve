import axios from 'axios';

export const API_BASE_URL = (import.meta.env.VITE_API_URL || '/api/v1').replace(/\/+$/, '');
export const API_ORIGIN = API_BASE_URL.startsWith('http')
  ? API_BASE_URL.replace(/\/api\/v1$/, '')
  : '';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor: attach token & request ID
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('flashreserve_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  if (!config.headers['x-request-id']) {
    config.headers['x-request-id'] = 'web-' + Math.random().toString(36).substring(2, 10);
  }

  return config;
});

// Response interceptor: unwrap data payload or standard error
api.interceptors.response.use(
  (response) => {
    if (response.data && response.data.success !== undefined) {
      return response.data;
    }
    return response;
  },
  (error) => {
    const errorResponse = error.response?.data?.error || {
      code: 'NETWORK_ERROR',
      message: error.message || 'Unable to connect to server. Please try again.',
    };
    return Promise.reject(errorResponse);
  }
);

export default api;
