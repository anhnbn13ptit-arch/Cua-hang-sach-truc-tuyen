import { useDispatch, useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import { removeFromCart, updateQuantity } from '../redux/cartSlice';

export default function Cart() {
  const items = useSelector((s) => s.cart.items);
  const dispatch = useDispatch();
  const total = items.reduce((s, i) => s + i.price * i.quantity, 0);

  if (items.length === 0) {
    return (
      <div style={{ padding: 24 }}>
        <p>Giỏ hàng trống.</p>
        <Link to="/">Tiếp tục mua sắm</Link>
      </div>
    );
  }

  return (
    <div style={{ padding: 24 }}>
      <h2>Giỏ hàng</h2>
      {items.map((i) => (
        <div key={i._id} style={{ display: 'flex', gap: 12, alignItems: 'center', marginBottom: 8 }}>
          <span style={{ flex: 1 }}>{i.title}</span>
          <span>{i.price.toLocaleString('vi-VN')}đ</span>
          <input
            type="number"
            min="1"
            value={i.quantity}
            style={{ width: 60 }}
            onChange={(e) =>
              dispatch(updateQuantity({ id: i._id, quantity: Number(e.target.value) }))
            }
          />
          <button onClick={() => dispatch(removeFromCart(i._id))}>Xóa</button>
        </div>
      ))}
      <h3>Tổng: {total.toLocaleString('vi-VN')}đ</h3>
      <Link to="/checkout">
        <button>Thanh toán</button>
      </Link>
    </div>
  );
}