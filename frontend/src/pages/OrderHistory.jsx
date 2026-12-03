import { useEffect, useState } from 'react';
import { getMyOrders, cancelOrder, updateOrderAddress } from '../api/orderApi';

export default function OrderHistory() {
  const [orders, setOrders] = useState([]);

  const load = async () => {
    const res = await getMyOrders();
    setOrders(res.data);
  };

  useEffect(() => {
    load();
  }, []);

  const handleCancel = async (id) => {
    if (window.confirm('Hủy đơn hàng này?')) {
      await cancelOrder(id);
      load();
    }
  };

  const handleEditAddress = async (order) => {
    const address = window.prompt('Địa chỉ mới:', order.shippingAddress.address);
    if (address) {
      await updateOrderAddress(order._id, { ...order.shippingAddress, address });
      load();
    }
  };

  return (
    <div style={{ padding: 24 }}>
      <h2>Lịch sử đơn hàng</h2>
      {orders.length === 0 && <p>Bạn chưa có đơn hàng nào.</p>}
      {orders.map((o) => (
        <div key={o._id} style={{ border: '1px solid #ccc', padding: 12, marginBottom: 12 }}>
          <p>
            Mã: {o._id} | Trạng thái: <b>{o.status}</b>
          </p>
          {o.items.map((i) => (
            <p key={i.book}>
              {i.title} x {i.quantity}
            </p>
          ))}
          <p>Giao tới: {o.shippingAddress.address}</p>
          <p>Tổng: {o.totalPrice.toLocaleString('vi-VN')}đ</p>
          {o.status === 'pending' && (
            <>
              <button onClick={() => handleEditAddress(o)}>Sửa địa chỉ</button>{' '}
              <button onClick={() => handleCancel(o._id)}>Hủy đơn</button>
            </>
          )}
        </div>
      ))}
    </div>
  );
}