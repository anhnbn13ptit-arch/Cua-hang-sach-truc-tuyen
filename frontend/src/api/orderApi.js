import axios from 'axios';
import { AUTH_EXPIRED_EVENT, clearToken, getToken } from './axios';

const rawApiUrl = (
  import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v1'
).replace(/\/+$/, '');

// Backend mount order routes tại /api/orders (cắt /v1 nếu VITE_API_URL kết thúc bằng /api/v1)
const ordersBaseURL = rawApiUrl.replace(/\/v1$/, '');

const api = axios.create({
  baseURL: ordersBaseURL,
  timeout: 45000,
});

api.interceptors.request.use((config) => {
  const token = getToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (
      axios.isAxiosError(error) &&
      error.response?.status === 401 &&
      getToken()
    ) {
      clearToken();
      window.dispatchEvent(new Event(AUTH_EXPIRED_EVENT));
    }
    return Promise.reject(error);
  }
);

export const createOrder = (data) => api.post('/orders', data);
export const getMyOrders = () => api.get('/orders/my');
export const getAllOrders = () => api.get('/orders');
export const updateOrderStatus = (id, status) => api.patch(`/orders/${id}/status`, { status });
export const updateOrderAddress = (id, shippingAddress) =>
  api.patch(`/orders/${id}/address`, { shippingAddress });
export const cancelOrder = (id) => api.patch(`/orders/${id}/cancel`);
export const deleteOrder = (id) => api.delete(`/orders/${id}`);
export const getRevenueStats = () => api.get('/orders/stats/revenue');