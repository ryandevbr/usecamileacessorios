import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import type { CartItem } from "./cart-math";

interface Ctx {
  cart: CartItem[];
  favorites: string[];
  cartOpen: boolean;
  setCartOpen: (v: boolean) => void;
  add: (id: string, size: string) => void;
  setQty: (id: string, size: string, qty: number) => void;
  toggleFav: (id: string) => void;
}
const StoreCtx = createContext<Ctx | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [cart, setCart] = useState<CartItem[]>([]);
  const [favorites, setFav] = useState<string[]>([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [loaded, setLoaded] = useState(false);
  useEffect(() => {
    try {
      const parsedCart = JSON.parse(localStorage.getItem("rb-cart") ?? "[]");
      if (Array.isArray(parsedCart)) {
        setCart(
          parsedCart.filter(
            (item): item is CartItem =>
              item != null &&
              typeof item === "object" &&
              typeof (item as CartItem).id === "string" &&
              typeof (item as CartItem).qty === "number" &&
              (item as CartItem).qty > 0,
          ),
        );
      }
      const parsedFav = JSON.parse(localStorage.getItem("rb-fav") ?? "[]");
      if (Array.isArray(parsedFav)) {
        setFav(parsedFav.filter((item): item is string => typeof item === "string"));
      }
    } catch {
      /* ignore */
    }
    setLoaded(true);
  }, []);
  useEffect(() => {
    if (!loaded) return;
    try {
      localStorage.setItem("rb-cart", JSON.stringify(cart));
      localStorage.setItem("rb-fav", JSON.stringify(favorites));
    } catch {
      /* ignore */
    }
  }, [cart, favorites, loaded]);

  const add = (id: string, size: string) => {
    const safeSize = size ?? "";
    setCart((c) => {
      const prev = Array.isArray(c) ? c : [];
      const f = prev.find((i) => i.id === id && i.size === safeSize);
      return f
        ? prev.map((i) => (i === f ? { ...i, qty: i.qty + 1 } : i))
        : [...prev, { id, size: safeSize, qty: 1 }];
    });
  };
  const setQty = (id: string, size: string, qty: number) =>
    setCart((c) => {
      const prev = Array.isArray(c) ? c : [];
      return qty <= 0
        ? prev.filter((i) => !(i.id === id && i.size === size))
        : prev.map((i) => (i.id === id && i.size === size ? { ...i, qty } : i));
    });
  const toggleFav = (id: string) =>
    setFav((f) => {
      const prev = Array.isArray(f) ? f : [];
      return prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
    });

  return (
    <StoreCtx.Provider value={{ cart, favorites, cartOpen, setCartOpen, add, setQty, toggleFav }}>
      {children}
    </StoreCtx.Provider>
  );
}

export function useStore() {
  const c = useContext(StoreCtx);
  if (!c) throw new Error("useStore fora do StoreProvider");
  return c;
}
