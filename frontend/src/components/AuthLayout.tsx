import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { BookOpen } from "lucide-react";
import "../styles/Auth.css";

interface AuthLayoutProps {
  title: string;
  subtitle: string;
  footer: ReactNode;
  children: ReactNode;
}

const AuthLayout = ({ title, subtitle, footer, children }: AuthLayoutProps) => (
  <div className="auth">
    <aside className="auth__brand">
      <Link to="/" className="logo">
        <BookOpen size={26} aria-hidden />
        <span>Bookstore</span>
      </Link>
      <p>Mỗi cuốn sách là một chuyến đi. Chọn chuyến tiếp theo của bạn.</p>
    </aside>

    <main className="auth__panel">
      <div className="auth__wrap">
        <h1>{title}</h1>
        <p className="auth__sub">{subtitle}</p>
        {children}
        <p className="auth__switch">{footer}</p>
      </div>
    </main>
  </div>
);

export default AuthLayout;