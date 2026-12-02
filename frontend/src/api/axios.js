import axios from 'axios';

/**
 * Custom Axios instance configured for PrepOS Backend
 * 
 * - withCredentials: true ensures httpOnly refreshToken cookie is automatically
 *   sent with requests (crucial for silent refresh & CORS compliance)
 * - Interceptors automatically attach the Bearer accessToken if present
 */
const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api',
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor: attach accessToken from localStorage/state if available
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('prepos_access_token');
    if (token) {
      config.headers['Authorization'] = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor: handle global errors like token expiry (401)
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response && error.response.status === 401) {
      // If token expired on a protected endpoint, clear local token
      // Note: Full silent refresh using cookie can be triggered here
      if (!error.config.url.includes('/auth/login') && !error.config.url.includes('/auth/register')) {
        localStorage.removeItem('prepos_access_token');
      }
    }
    return Promise.reject(error);
  }
);

export default api;
