import axios from 'axios';

const EVENT_API_BASE_URL = 'http://localhost:8084';

export const eventApi = axios.create({
  baseURL: EVENT_API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

eventApi.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);
