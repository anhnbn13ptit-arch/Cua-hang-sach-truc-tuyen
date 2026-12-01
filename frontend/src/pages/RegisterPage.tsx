import { useState, type FormEvent } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { AlertCircle, LoaderCircle, Lock, Mail, UserRound } from "lucide-react";
import AuthLayout from "../components/AuthLayout";
import AuthField from "../components/AuthField";
import { useAuth } from "../hooks/useAuth";
import { getErrorMessage } from "../api/axios";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Kiểm tra giống backend để báo lỗi ngay, không cần gọi API
const validate = (
  name: string,
  email: string,
  password: string,
  confirm: string
): string | null => {
  if (name.trim().length < 2 || name.trim().length > 50) {
    return "Tên phải từ 2 đến 50 ký tự";
  }
  if (!EMAIL_REGEX.test(email.trim())) return "Email không hợp lệ";
  if (password.length < 8) return "Mật khẩu phải có ít nhất 8 ký tự";
  if (password.length > 72) return "Mật khẩu tối đa 72 ký tự";
  if (password !== confirm) return "Mật khẩu nhập lại không khớp";
  return null;
};

const RegisterPage = () => {
  const { user, initializing, register } = useAuth();
  const navigate = useNavigate();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (initializing) return null;
  if (user) return <Navigate to="/" replace />;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();

    const problem = validate(name, email, password, confirm);
    if (problem) {
      setError(problem);
      return;
    }

    setError(null);
    setSubmitting(true);

    try {
      await register(name.trim(), email.trim(), password);
      navigate("/", { replace: true });
    } catch (err: unknown) {
      setError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout
      title="Tạo tài khoản"
      subtitle="Chỉ mất một phút để bắt đầu."
      footer={
        <>
          Đã có tài khoản? <Link to="/login">Đăng nhập</Link>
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
          label="Họ và tên"
          type="text"
          icon={UserRound}
          value={name}
          onChange={setName}
          autoComplete="name"
        />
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
          autoComplete="new-password"
          placeholder="Ít nhất 8 ký tự"
        />
        <AuthField
          label="Nhập lại mật khẩu"
          type="password"
          icon={Lock}
          value={confirm}
          onChange={setConfirm}
          autoComplete="new-password"
        />

        <button type="submit" className="btn auth__submit" disabled={submitting}>
          {submitting && <LoaderCircle size={18} className="spin" aria-hidden />}
          {submitting ? "Đang tạo tài khoản" : "Đăng ký"}
        </button>
      </form>
    </AuthLayout>
  );
};

export default RegisterPage;