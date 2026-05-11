import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type PropsWithChildren
} from "react";
import { api } from "../../api/client";
import type { Cart } from "../../api/types";
import { useAuth } from "../auth/AuthContext";

type CartContextValue = {
  cart: Cart;
  refreshCart: () => Promise<void>;
  addToCart: (productId: string, quantity?: number) => Promise<void>;
  updateCartItem: (cartItemId: string, quantity: number) => Promise<void>;
  removeCartItem: (cartItemId: string) => Promise<void>;
  clearLocalCart: () => void;
};

const emptyCart: Cart = { items: [], grandTotal: 0, totalItems: 0 };
const CartContext = createContext<CartContextValue | undefined>(undefined);

export function CartProvider({ children }: PropsWithChildren) {
  const { isAuthenticated, user } = useAuth();
  const [cart, setCart] = useState<Cart>(emptyCart);

  const refreshCart = useCallback(async () => {
    if (!isAuthenticated || user?.role !== "Customer") {
      setCart(emptyCart);
      return;
    }

    const nextCart = await api.getCart();
    setCart(nextCart);
  }, [isAuthenticated, user?.role]);

  useEffect(() => {
    refreshCart().catch(() => setCart(emptyCart));
  }, [refreshCart]);

  const value = useMemo<CartContextValue>(
    () => ({
      cart,
      refreshCart,
      addToCart: async (productId, quantity = 1) => {
        const nextCart = await api.addToCart(productId, quantity);
        setCart(nextCart);
      },
      updateCartItem: async (cartItemId, quantity) => {
        const nextCart = await api.updateCartItem(cartItemId, quantity);
        setCart(nextCart);
      },
      removeCartItem: async (cartItemId) => {
        const nextCart = await api.removeCartItem(cartItemId);
        setCart(nextCart);
      },
      clearLocalCart: () => setCart(emptyCart)
    }),
    [cart, refreshCart]
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error("useCart must be used within CartProvider.");
  }

  return context;
}
