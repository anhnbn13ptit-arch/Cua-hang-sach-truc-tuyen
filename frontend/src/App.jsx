import { Routes, Route, Link } from 'react-router-dom'
import Cart from './pages/Cart'
import Checkout from './pages/Checkout'
import OrderHistory from './pages/OrderHistory'
import AdminOrder from './pages/AdminOrder'

// Các trang của Đức và Nhật Anh: bỏ comment khi file của họ đã có code
// import Home from './pages/Home'
// import Login from './pages/Login'
// import Profile from './pages/Profile'
// import BookDetail from './pages/BookDetail'
// import AdminBook from './pages/AdminBook'

function App() {
  return (
    <>
      <nav style={{ display: 'flex', gap: 16, padding: 16, borderBottom: '1px solid #ccc' }}>
        <Link to="/">Trang chủ</Link>
        <Link to="/cart">Giỏ hàng</Link>
        <Link to="/orders">Đơn hàng của tôi</Link>
        <Link to="/admin/orders">Quản lý đơn hàng</Link>
      </nav>

      <Routes>
        <Route path="/" element={<p style={{ padding: 24 }}>Trang chủ (đang chờ nhóm)</p>} />

        {/* Phần của Tùng */}
        <Route path="/cart" element={<Cart />} />
        <Route path="/checkout" element={<Checkout />} />
        <Route path="/orders" element={<OrderHistory />} />
        <Route path="/admin/orders" element={<AdminOrder />} />

        {/* Phần của Đức và Nhật Anh: thêm sau
        <Route path="/login" element={<Login />} />
        <Route path="/profile" element={<Profile />} />
        <Route path="/books/:id" element={<BookDetail />} />
        <Route path="/admin/books" element={<AdminBook />} /> */}
      </Routes>
    </>
  )
}

export default App