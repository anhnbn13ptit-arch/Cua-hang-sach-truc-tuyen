import { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link, useNavigate } from 'react-router-dom';
import { createOrder } from '../api/orderApi';
import { clearCart } from '../redux/cartSlice';
import './Checkout.css';

const money = (n) => Number(n || 0).toLocaleString('vi-VN') + 'đ';

export default function Checkout() {
  const items = useSelector((s) => s.cart.items);
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const [form, setForm] = useState({ fullName: '', phone: '', address: '' });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const total = items.reduce((s, i) => s + i.price * i.quantity, 0);

  const set = (key) => (e) => {
    setForm({ ...form, [key]: e.target.value });
    setErrors({ ...errors, [key]: '' });
  };

  const validate = () => {
    const next = {};
    if (!form.fullName.trim()) next.fullName = 'Vui lòng nhập họ tên';
    if (!/^(0|\+84)\d{9,10}$/.test(form.phone.trim())) {
      next.phone = 'Số điện thoại không hợp lệ';
    }
    if (!form.address.trim()) next.address = 'Vui lòng nhập địa chỉ giao hàng';
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setServerError('');
    if (!validate()) return;

    setSubmitting(true);
    try {
      await createOrder({
        items: items.map((i) => ({
          book: i._id,
          title: i.title,
          price: i.price,
          quantity: i.quantity,
        })),
        shippingAddress: {
          fullName: form.fullName.trim(),
          phone: form.phone.trim(),
          address: form.address.trim(),
        },
      });
      dispatch(clearCart());
      navigate('/orders');
    } catch (err) {
      setServerError(err.response?.data?.message || 'Đặt hàng thất bại, vui lòng thử lại');
    } finally {
      setSubmitting(false);
    }
  };

  if (items.length === 0) {
    return (
      <div className="checkout-page">
        <div className="checkout-empty">
          <h2>Giỏ hàng trống</h2>
          <p>Hãy thêm sách vào giỏ trước khi thanh toán.</p>
          <Link to="/">Tiếp tục mua sắm</Link>
        </div>
      </div>
    );
  }

  const field = (key, label, placeholder) => (
    <div className={`checkout-field ${errors[key] ? 'checkout-field--error' : ''}`}>
      <label htmlFor={key}>{label}</label>
      <input
        id={key}
        placeholder={placeholder}
        value={form[key]}
        onChange={set(key)}
      />
      {errors[key] && <span className="checkout-field-error">{errors[key]}</span>}
    </div>
  );

  return (
    <div className="checkout-page">
      <h2 className="checkout-title">Thanh toán</h2>

      <form className="checkout-layout" onSubmit={handleSubmit} noValidate>
        <div className="checkout-card">
          <h3>Thông tin giao hàng</h3>
          {field('fullName', 'Họ và tên', 'Nguyễn Văn A')}
          {field('phone', 'Số điện thoại', '0901234567')}
          {field('address', 'Địa chỉ giao hàng', 'Số nhà, đường, quận/huyện, tỉnh/thành')}
        </div>

        <div className="checkout-card">
          <h3>Đơn hàng ({items.length} sản phẩm)</h3>

          <div className="checkout-summary-list">
            {items.map((i) => (
              <div className="checkout-summary-item" key={i._id}>
                {i.image ? (
                  <img className="checkout-summary-img" src={i.image} alt={i.title} />
                ) : (
                  <div className="checkout-summary-img" />
                )}
                <div>
                  <div className="checkout-summary-name">{i.title}</div>
                  <div className="checkout-summary-qty">Số lượng: {i.quantity}</div>
                </div>
                <div className="checkout-summary-price">{money(i.price * i.quantity)}</div>
              </div>
            ))}
          </div>

          <div className="checkout-total">
            <span>Tổng cộng</span>
            <span>{money(total)}</span>
          </div>

          {serverError && <p className="checkout-error">{serverError}</p>}

          <button className="checkout-submit" type="submit" disabled={submitting}>
            {submitting ? 'Đang đặt hàng...' : 'Đặt hàng'}
          </button>
        </div>
      </form>
    </div>
  );
}