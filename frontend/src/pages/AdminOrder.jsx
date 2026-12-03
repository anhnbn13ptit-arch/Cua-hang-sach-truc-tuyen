import { useEffect, useState } from 'react';
import {
  getAllOrders,
  updateOrderStatus,
  deleteOrder,
  getRevenueStats,
} from '../api/orderApi';

const STATUSES = ['pending', 'confirmed', 'shipping', 'delivered', 'cancelled'];

export default function AdminOrder() {
  const [orders, setOrders] = useState([]);
  const [stats, setStats] = useState([]);

  const load = async () => {
    const [o, s] = await Promise.all([getAllOrders(), getRevenueStats()]);
    setOrders(o.data);
    setStats(s.data);
  };

  useEffect(() => {
    load();
  }, []);

  return (
    <div style={{ padding: 24 }}>
      <h2>Doanh thu theo tháng (đơn đã giao)</h2>
      <table border="1" cellPadding="6">
        <thead>
          <tr>
            <th>Tháng</th>
            <th>Số đơn</th>
            <th>Doanh thu</th>
          </tr>
        </thead>
        <tbody>
          {stats.map((s) => (
            <tr key={`${s._id.year}-${s._id.month}`}>
              <td>{s._id.month}/{s._id.year}</td>
              <td>{s.orders}</td>
              <td>{s.revenue.toLocaleString('vi-VN')}đ</td>
            </tr>
          ))}
        </tbody>
      </table>

      <h2>Quản lý đơn hàng</h2>
      <table border="1" cellPadding="6">
        <thead>
          <tr>
            <th>Khách</th>
            <th>Địa chỉ</th>
            <th>Tổng</th>
            <th>Trạng thái</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          {orders.map((o) => (
            <tr key={o._id}>
              <td>{o.user?.name || o.shippingAddress.fullName}</td>
              <td>{o.shippingAddress.address}</td>
              <td>{o.totalPrice.toLocaleString('vi-VN')}đ</td>
              <td>
                <select
                  value={o.status}
                  onChange={async (e) => {
                    await updateOrderStatus(o._id, e.target.value);
                    load();
                  }}
                >
                  {STATUSES.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </td>
              <td>
                <button
                  onClick={async () => {
                    if (window.confirm('Xóa đơn này?')) {
                      await deleteOrder(o._id);
                      load();
                    }
                  }}
                >
                  Xóa
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}