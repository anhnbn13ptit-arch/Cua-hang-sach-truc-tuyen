import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  AlertCircle,
  ArrowLeft,
  BookOpen,
  CircleCheck,
  LoaderCircle,
  Lock,
  LogOut,
  Mail,
  ShieldCheck,
  Trash2,
  UserRound
} from "lucide-react";
import AuthField from "../components/AuthField";
import { useAuth } from "../hooks/useAuth";
import { changePasswordRequest } from "../api/authApi";
import { getErrorMessage } from "../api/axios";
import type { User } from "../types/auth";
import "../styles/auth.css";
import "../styles/profile.css";

interface FormMessageProps {
  error: string | null;
  success: string | null;
}

const FormMessage = ({ error, success }: FormMessageProps) => {
  if (error) {
    return (
      <div className="auth__error" role="alert">
        <AlertCircle size={18} aria-hidden />
        <span>{error}</span>
      </div>
    );
  }
  if (success) {
    return (
      <div className="form-ok" role="status">
        <CircleCheck size={18} aria-hidden />
        <span>{success}</span>
      </div>
    );
  }
  return null;
};

// Form đổi tên
const InfoForm = ({ user }: { user: User }) => {
  const { updateProfile } = useAuth();

  const [name, setName] = useState(user.name);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const unchanged = name.trim() === user.name;

  const handleChange = (value: string) => {
    setName(value);
    setSuccess(null);
    setError(null);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();

    if (name.trim().length < 2 || name.trim().length > 50) {
      setError("Tên phải từ 2 đến 50 ký tự");
      return;
    }

    setError(null);
    setSubmitting(true);

    try {
      await updateProfile(name.trim());
      setSuccess("Đã lưu thay đổi");
    } catch (err: unknown) {
      setError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form className="auth__form" onSubmit={handleSubmit} noValidate>
      <FormMessage error={error} success={success} />

      <AuthField
        label="Họ và tên"
        type="text"
        icon={UserRound}
        value={name}
        onChange={handleChange}
        autoComplete="name"
      />
      <AuthField
        label="Email"
        type="email"
        icon={Mail}
        value={user.email}
        onChange={() => undefined}
        autoComplete="email"
        disabled
      />

      <button
        type="submit"
        className="btn profile__save"
        disabled={submitting || unchanged}
      >
        {submitting && <LoaderCircle size={18} className="spin" aria-hidden />}
        Lưu thay đổi
      </button>
    </form>
  );
};

// Form đổi mật khẩu
const PasswordForm = () => {
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSuccess(null);

    if (next.length < 8) {
      setError("Mật khẩu mới phải có ít nhất 8 ký tự");
      return;
    }
    if (next.length > 72) {
      setError("Mật khẩu mới tối đa 72 ký tự");
      return;
    }
    if (next !== confirm) {
      setError("Mật khẩu nhập lại không khớp");
      return;
    }
    if (next === current) {
      setError("Mật khẩu mới phải khác mật khẩu hiện tại");
      return;
    }

    setError(null);
    setSubmitting(true);

    try {
      await changePasswordRequest({
        currentPassword: current,
        newPassword: next
      });
      setCurrent("");
      setNext("");
      setConfirm("");
      setSuccess("Đã đổi mật khẩu");
    } catch (err: unknown) {
      setError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form className="auth__form" onSubmit={handleSubmit} noValidate>
      <FormMessage error={error} success={success} />

      <AuthField
        label="Mật khẩu hiện tại"
        type="password"
        icon={Lock}
        value={current}
        onChange={setCurrent}
        autoComplete="current-password"
      />
      <AuthField
        label="Mật khẩu mới"
        type="password"
        icon={Lock}
        value={next}
        onChange={setNext}
        autoComplete="new-password"
        placeholder="Ít nhất 8 ký tự"
      />
      <AuthField
        label="Nhập lại mật khẩu mới"
        type="password"
        icon={Lock}
        value={confirm}
        onChange={setConfirm}
        autoComplete="new-password"
      />

      <button type="submit" className="btn profile__save" disabled={submitting}>
        {submitting && <LoaderCircle size={18} className="spin" aria-hidden />}
        Đổi mật khẩu
      </button>
    </form>
  );
};

// Xóa tài khoản (cần nhập lại mật khẩu)
const DeleteAccountForm = ({ isAdmin }: { isAdmin: boolean }) => {
  const { deleteAccount } = useAuth();
  const navigate = useNavigate();

  const [open, setOpen] = useState(false);
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (isAdmin) {
    return (
      <p className="profile__note">
        Tài khoản quản trị không thể tự xóa để tránh mất quyền quản lý cửa hàng.
      </p>
    );
  }

  const cancel = () => {
    setOpen(false);
    setPassword("");
    setError(null);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();

    if (!password) {
      setError("Vui lòng nhập mật khẩu để xác nhận");
      return;
    }

    setError(null);
    setSubmitting(true);

    try {
      await deleteAccount(password);
      navigate("/", { replace: true });
    } catch (err: unknown) {
      setError(getErrorMessage(err));
      setSubmitting(false);
    }
  };

  if (!open) {
    return (
      <>
        <p className="profile__note">
          Xóa vĩnh viễn tài khoản và toàn bộ thông tin của bạn khỏi cửa hàng.
        </p>
        <button
          type="button"
          className="btn btn--danger-outline"
          onClick={() => setOpen(true)}
        >
          <Trash2 size={18} aria-hidden /> Xóa tài khoản
        </button>
      </>
    );
  }

  return (
    <form className="auth__form" onSubmit={handleSubmit} noValidate>
      <div className="auth__error" role="alert">
        <AlertCircle size={18} aria-hidden />
        <span>Hành động này không thể hoàn tác. Tài khoản của bạn sẽ bị xóa vĩnh viễn.</span>
      </div>

      {error && <p className="field__error">{error}</p>}

      <AuthField
        label="Nhập mật khẩu để xác nhận"
        type="password"
        icon={Lock}
        value={password}
        onChange={setPassword}
        autoComplete="current-password"
      />

      <div className="profile__actions">
        <button type="submit" className="btn btn--danger" disabled={submitting}>
          {submitting && <LoaderCircle size={18} className="spin" aria-hidden />}
          Xóa vĩnh viễn
        </button>
        <button
          type="button"
          className="btn btn--ghost"
          onClick={cancel}
          disabled={submitting}
        >
          Hủy
        </button>
      </div>
    </form>
  );
};

const ProfilePage = () => {
  const { user, isAdmin, logout } = useAuth();

  if (!user) return null;

  return (
    <>
      <header className="header">
        <div className="container header__inner">
          <Link to="/" className="logo">
            <BookOpen size={26} aria-hidden />
            <span>Bookstore</span>
          </Link>

          <Link to="/" className="profile__back">
            <ArrowLeft size={18} aria-hidden /> Về cửa hàng
          </Link>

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
      </header>

      <main className="profile">
        <section className="profile__summary">
          <div className="profile__avatar" aria-hidden>
            {user.name.charAt(0).toUpperCase()}
          </div>
          <div>
            <h1>{user.name}</h1>
            <p className="profile__email">{user.email}</p>
            <div className="profile__tags">
              {isAdmin ? (
                <span className="user__badge">
                  <ShieldCheck size={14} aria-hidden /> Quản trị viên
                </span>
              ) : (
                <span className="tag">Thành viên</span>
              )}
            </div>
          </div>
        </section>

        <section className="profile__section">
          <h2>Thông tin cá nhân</h2>
          <InfoForm user={user} />
        </section>

        <section className="profile__section">
          <h2>Đổi mật khẩu</h2>
          <PasswordForm />
        </section>

        <section className="profile__section profile__danger">
          <h2>Xóa tài khoản</h2>
          <DeleteAccountForm isAdmin={isAdmin} />
        </section>
      </main>
    </>
  );
};

export default ProfilePage;