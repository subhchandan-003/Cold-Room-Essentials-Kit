import axios from 'axios';

const api = axios.create({ baseURL: '/api' });

/* Attach token to every request if present */
api.interceptors.request.use((cfg) => {
  const token = localStorage.getItem('crk_token');
  if (token) cfg.headers.Authorization = `Bearer ${token}`;
  return cfg;
});

/* On 401, redirect to login */
api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401) {
      localStorage.removeItem('crk_token');
      window.location.href = '/login';
    }
    return Promise.reject(err);
  },
);

export default api;
