import axios from 'axios';

const API_URL = 'http://localhost:5001/api';

const api = axios.create({ baseURL: API_URL });

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('tradepilot_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401) {
      localStorage.removeItem('tradepilot_token');
      localStorage.removeItem('tradepilot_user');
      window.location.href = '/login';
    }
    return Promise.reject(err);
  }
);

export const authAPI = {
  register: (data: { name: string; email: string; password: string }) => api.post('/auth/register', data),
  login: (data: { email: string; password: string }) => api.post('/auth/login', data),
  me: () => api.get('/auth/me'),
  updateProfile: (data: any) => api.post('/auth/update-profile', data),
};

export const marketAPI = {
  getStocks: (params?: { exchange?: string; sector?: string; search?: string }) => api.get('/market/stocks', { params }),
  getQuote: (symbol: string) => api.get(`/market/quote/${symbol}`),
  getHistory: (symbol: string) => api.get(`/market/history/${symbol}`),
  getExchanges: () => api.get('/market/exchanges'),
  getSectors: () => api.get('/market/sectors'),
  getNews: (symbol?: string) => api.get('/market/news', { params: { symbol } }),
};

export const tradeAPI = {
  placeOrder: (data: any) => api.post('/trades/place', data),
  getOrders: () => api.get('/trades/orders'),
  getHistory: () => api.get('/trades/history'),
};

export const portfolioAPI = {
  get: () => api.get('/portfolio'),
  reset: () => api.post('/portfolio/reset'),
};

export const watchlistAPI = {
  get: () => api.get('/watchlist'),
  add: (symbol: string) => api.post('/watchlist/add', { symbol }),
  remove: (symbol: string) => api.delete(`/watchlist/${symbol}`),
};

export const alertAPI = {
  get: () => api.get('/alerts'),
  create: (data: any) => api.post('/alerts', data),
  remove: (id: string) => api.delete(`/alerts/${id}`),
};

export default api;
