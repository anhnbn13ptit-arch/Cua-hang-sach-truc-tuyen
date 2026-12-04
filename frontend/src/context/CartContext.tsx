import {
  createContext,
  useCallback,
  useMemo,
  useState,
  type ReactNode
} from "react";
import type { Book } from "../types/book";

export interface CartContextValue {
  count: number;
  addToCart: (book: Book, quantity?: number) => void;
}

export const CartContext = createContext<CartContextValue | null>(null);

// Tạm thời chỉ đếm số lượng. Khi có API giỏ hàng thì gọi ở addToCart.
export const CartProvider = ({ children }: { children: ReactNode }) => {
  const [count, setCount] = useState(0);

  const addToCart = useCallback(
    (_book: Book, quantity = 1) => setCount((n) => n + quantity),
    []
  );

  const value = useMemo(() => ({ count, addToCart }), [count, addToCart]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
};