import axios from 'axios';

const resolveBaseURL = () => {
  const configured = process.env.NEXT_PUBLIC_API_URL;
  if (configured) return configured;
  if (typeof window !== 'undefined') {
    const currentOrigin = window.location.origin;
    if (currentOrigin.includes('localhost') || currentOrigin.includes('127.0.0.1')) {
      return 'http://localhost:5000/api';
    }
  }
  return 'http://localhost:5000/api';
};

const api = axios.create({
  baseURL: resolveBaseURL(),
});

api.interceptors.request.use(
  (config) => {
    if (typeof window !== 'undefined') {
      const token = localStorage.getItem('token');
      if (token && config.headers) {
        config.headers.Authorization = `Bearer ${token}`;
      }
    }
    return config;
  },
  (error) => Promise.reject(error)
);

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    if (status === 401 && typeof window !== 'undefined') {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/auth/login';
    }

    const standardizedError = {
      message: error.response?.data?.error || error.message,
      status: status || 500,
      errors: error.response?.data?.errors || [],
    };

    return Promise.reject(standardizedError);
  }
);

export default api;
