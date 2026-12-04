import axios from 'axios';

const api = axios.create({ baseURL: import.meta.env.VITE_API_URL || '/api' });

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('rf_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const url = error.config?.url || '';
    const isAuthSubmission = url.endsWith('/auth/login') || url.endsWith('/auth/register');
    if (error.response?.status === 401 && !isAuthSubmission) {
      localStorage.removeItem('rf_token');
      localStorage.removeItem('rf_user');
      localStorage.removeItem('rf_provider');
      localStorage.removeItem('rf_customer');
      localStorage.removeItem('rf_driver');
      window.dispatchEvent(new Event('rf:unauthorized'));
      const path = window.location.pathname;
      if (path.startsWith('/customer') || path.startsWith('/provider') || path.startsWith('/driver') || path.startsWith('/admin')) {
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

export default api;
