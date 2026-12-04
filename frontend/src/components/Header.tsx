import { Link } from "react-router-dom";
import {
  BookOpen,
  LogOut,
  Search,
  ShieldCheck,
  ShoppingCart,
  UserRound
} from "lucide-react";
import { useAuth } from "../hooks/useAuth";
import "../styles/auth.css";

interface HeaderProps {
  onHome: () => void;
  cartCount?: number;
  // Không truyền hai prop này thì ẩn ô tìm kiếm (dùng ở trang chi tiết)
  query?: string;
  onQueryChange?: (value: string) => void;
}

const Header = ({
  onHome,
  query = "",
  onQueryChange,
  cartCount = 0
}: HeaderProps) => {
  const { user, isAdmin, logout } = useAuth();

  return (
    <header className="header">
      <div className="container header__inner">
        <button type="button" className="logo" onClick={onHome}>
          <BookOpen size={26} strokeWidth={2} aria-hidden />
          <span>Bookstore</span>
        </button>

        {onQueryChange ? (
          <label className="search">
            <Search size={18} aria-hidden />
            <input
              type="search"
              value={query}
              onChange={(e) => onQueryChange(e.target.value)}
              placeholder="Tìm theo tên sách hoặc tác giả"
              aria-label="Tìm sách"
            />
          </label>
        ) : (
          <div className="header__spacer" />
        )}

        <div className="header__actions">
          <button
            type="button"
            className="cart"
            aria-label={`Giỏ hàng, ${cartCount} sản phẩm`}
          >
            <ShoppingCart size={22} aria-hidden />
            {cartCount > 0 && <span className="cart__count">{cartCount}</span>}
          </button>

          {user ? (
            <div className="user">
              <Link to="/profile" className="user__name" title="Hồ sơ của tôi">
                <UserRound size={18} aria-hidden />
                <span>{user.name}</span>
              </Link>
              {isAdmin && (
                <span className="user__badge">
                  <ShieldCheck size={14} aria-hidden /> Admin
                </span>
              )}
              <button
                type="button"
                className="user__logout"
                onClick={logout}
                aria-label="Đăng xuất"
                title="Đăng xuất"
              >
                <LogOut size={20} aria-hidden />
              </button>
            </div>
          ) : (
            <div className="user">
              <Link to="/login" className="user__link">
                Đăng nhập
              </Link>
              <Link to="/register" className="btn btn--small">
                Đăng ký
              </Link>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};

export default Header;