import { useDispatch, useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import { removeFromCart, updateQuantity } from '../redux/cartSlice';
import './Cart.css';

const money = (n) => Number(n || 0).toLocaleString('vi-VN') + 'đ';

export default function Cart() {
  const items = useSelector((s) => s.cart.items);
  const dispatch = useDispatch();
  const total = items.reduce((s, i) => s + i.price * i.quantity, 0);

  if (items.length === 0) {
    return (
      <div className="cart-page">
        <div className="cart-empty">
          <h2>Giỏ hàng của bạn đang trống</h2>
          <Link to="/">Tiếp tục mua sắm</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="cart-page">
      <h2 className="cart-title">Giỏ hàng ({items.length} sản phẩm)</h2>

      <div className="cart-list">
        {items.map((i) => (
          <div className="cart-item" key={i._id}>
            {i.image || i.thumbnail ? (
              <img className="cart-item-img" src={i.image || i.thumbnail} alt={i.title} />
            ) : (
              <div className="cart-item-img" />
            )}
            <div className="cart-item-title">{i.title}</div>
            <div className="cart-item-price">{money(i.price)}</div>
            <div className="cart-qty">
              <button
                onClick={() =>
                  dispatch(updateQuantity({ id: i._id, quantity: i.quantity - 1 }))
                }
              >
                −
              </button>
              <span>{i.quantity}</span>
              <button
                onClick={() =>
                  dispatch(updateQuantity({ id: i._id, quantity: i.quantity + 1 }))
                }
              >
                +
              </button>
            </div>
            <button className="cart-remove" onClick={() => dispatch(removeFromCart(i._id))}>
              Xóa
            </button>
          </div>
        ))}
      </div>

      <div className="cart-summary">
        <span className="cart-total">Tổng: {money(total)}</span>
        <Link to="/checkout">
          <button className="cart-checkout">Thanh toán</button>
        </Link>
      </div>
    </div>
  );
}