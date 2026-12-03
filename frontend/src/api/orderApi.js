import axios from 'axios';

// Đổi cổng nếu backend của bạn không chạy ở 5000
const api = axios.create({ baseURL: 'http://localhost:5000/api' });

// TẠM: giả lập đăng nhập cho tempAuth ở backend.
// Xóa khối này khi Đức làm xong đăng nhập thật.
api.interceptors.request.use((config) => {
  config.headers['x-user-id'] = '64b1f0c2a1b2c3d4e5f60718';
  config.headers['x-user-role'] = localStorage.getItem('role') || 'user';
  return config;
});

export const createOrder = (data) => api.post('/orders', data);
export const getMyOrders = () => api.get('/orders/my');
export const getAllOrders = () => api.get('/orders');
export const updateOrderStatus = (id, status) => api.patch(`/orders/${id}/status`, { status });
export const updateOrderAddress = (id, shippingAddress) =>
  api.patch(`/orders/${id}/address`, { shippingAddress });
export const cancelOrder = (id) => api.patch(`/orders/${id}/cancel`);
export const deleteOrder = (id) => api.delete(`/orders/${id}`);
export const getRevenueStats = () => api.get('/orders/stats/revenue');