import {
  createContext,
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode
} from "react";
import {
  AUTH_EXPIRED_EVENT,
  clearToken,
  getToken,
  setToken
} from "../api/axios";
import {
  getMeRequest,
  loginRequest,
  registerRequest,
  updateProfileRequest,
  deleteAccountRequest
} from "../api/authApi";
import type { User } from "../types/auth";

export interface AuthContextValue {
  user: User | null;
  isAdmin: boolean;
  // true trong lúc kiểm tra token đã lưu khi mở trang
  initializing: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (name: string, email: string, password: string) => Promise<void>;
  updateProfile: (name: string) => Promise<void>;
  deleteAccount: (password: string) => Promise<void>;
  logout: () => void;
}

export const AuthContext = createContext<AuthContextValue | null>(null);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [initializing, setInitializing] = useState<boolean>(() => !!getToken());

  // Khôi phục phiên đăng nhập từ token đã lưu
  useEffect(() => {
    if (!getToken()) return;

    let cancelled = false;

    getMeRequest()
      .then((me) => {
        if (!cancelled) setUser(me);
      })
      .catch(() => clearToken())
      .finally(() => {
        if (!cancelled) setInitializing(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  // Token hết hạn giữa chừng
  useEffect(() => {
    const handleExpired = () => setUser(null);
    window.addEventListener(AUTH_EXPIRED_EVENT, handleExpired);
    return () => window.removeEventListener(AUTH_EXPIRED_EVENT, handleExpired);
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    const { token, user: loggedIn } = await loginRequest({ email, password });
    setToken(token);
    setUser(loggedIn);
  }, []);

  const register = useCallback(
    async (name: string, email: string, password: string) => {
      const { token, user: created } = await registerRequest({
        name,
        email,
        password
      });
      setToken(token);
      setUser(created);
    },
    []
  );

  const updateProfile = useCallback(async (name: string) => {
    const updated = await updateProfileRequest({ name });
    setUser(updated);
  }, []);

  const deleteAccount = useCallback(async (password: string) => {
    await deleteAccountRequest(password);
    clearToken();
    setUser(null);
  }, []);

  const logout = useCallback(() => {
    clearToken();
    setUser(null);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      isAdmin: user?.role === "admin",
      initializing,
      login,
      register,
      updateProfile,
      deleteAccount,
      logout
    }),
    [user, initializing, login, register, updateProfile, deleteAccount, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};