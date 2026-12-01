import { useState, type FormEvent } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { AlertCircle, LoaderCircle, Lock, Mail } from "lucide-react";
import AuthLayout from "../components/AuthLayout";
import AuthField from "../components/AuthField";
import { useAuth } from "../hooks/useAuth";
import { getErrorMessage } from "../api/axios";

const LoginPage = () => {
  const { user, initializing, login } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (initializing) return null;
  if (user) return <Navigate to="/" replace />;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      await login(email.trim(), password);
      navigate("/", { replace: true });
    } catch (err: unknown) {
      setError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout
      title="Đăng nhập"
      subtitle="Nhập email và mật khẩu để tiếp tục."
      footer={
        <>
          Chưa có tài khoản? <Link to="/register">Đăng ký</Link>
        </>
      }
    >
      <form className="auth__form" onSubmit={handleSubmit} noValidate>
        {error && (
          <div className="auth__error" role="alert">
            <AlertCircle size={18} aria-hidden />
            <span>{error}</span>
          </div>
        )}

        <AuthField
          label="Email"
          type="email"
          icon={Mail}
          value={email}
          onChange={setEmail}
          autoComplete="email"
          placeholder="ban@example.com"
        />
        <AuthField
          label="Mật khẩu"
          type="password"
          icon={Lock}
          value={password}
          onChange={setPassword}
          autoComplete="current-password"
        />

        <button type="submit" className="btn auth__submit" disabled={submitting}>
          {submitting && <LoaderCircle size={18} className="spin" aria-hidden />}
          {submitting ? "Đang đăng nhập" : "Đăng nhập"}
        </button>
      </form>
    </AuthLayout>
  );
};

export default LoginPage;