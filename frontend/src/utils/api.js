import axios from 'axios';

const api = axios.create({
  baseURL: '/api',
});

// Request interceptor for auth token
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error?.response?.status;
    const message = String(error?.response?.data?.error || '').toLowerCase();
    const hasTokenIssue = message.includes('token') || message.includes('session');

    if ((status === 401 || status === 403) && hasTokenIssue) {
      localStorage.removeItem('token');
      localStorage.removeItem('authUser');
      window.dispatchEvent(new Event('auth_error'));
    }

    return Promise.reject(error);
  }
);

export default api;

