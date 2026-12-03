import { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { createOrder } from '../api/orderApi';
import { clearCart } from '../redux/cartSlice';

export default function Checkout() {
  const items = useSelector((s) => s.cart.items);
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const [form, setForm] = useState({ fullName: '', phone: '', address: '' });
  const [error, setError] = useState('');
  const total = items.reduce((s, i) => s + i.price * i.quantity, 0);

  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  const handleSubmit = async () => {
    if (!form.fullName || !form.phone || !form.address) {
      setError('Vui lòng nhập đầy đủ thông tin giao hàng');
      return;
    }
    try {
      await createOrder({
        items: items.map((i) => ({
          book: i._id,
          title: i.title,
          price: i.price,
          quantity: i.quantity,
        })),
        shippingAddress: form,
      });
      dispatch(clearCart());
      navigate('/orders');
    } catch (e) {
      setError(e.response?.data?.message || 'Đặt hàng thất bại');
    }
  };

  return (
    <div style={{ padding: 24, display: 'grid', gap: 8, maxWidth: 400 }}>
      <h2>Thanh toán</h2>
      <input placeholder="Họ tên" value={form.fullName} onChange={set('fullName')} />
      <input placeholder="Số điện thoại" value={form.phone} onChange={set('phone')} />
      <input placeholder="Địa chỉ giao hàng" value={form.address} onChange={set('address')} />
      <p>Tổng tiền: {total.toLocaleString('vi-VN')}đ</p>
      {error && <p style={{ color: 'red' }}>{error}</p>}
      <button onClick={handleSubmit} disabled={items.length === 0}>
        Đặt hàng
      </button>
    </div>
  );
}