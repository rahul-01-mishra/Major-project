import { useEffect, useState } from "react";

export type CartItem = {
  id: string;
  name: string;
  price: number;
  quantity: number;
  stock: number;
};

const KEY = "medshop_cart";

function read(): CartItem[] {
  if (typeof window === "undefined") return [];
  try {
    return JSON.parse(localStorage.getItem(KEY) || "[]");
  } catch {
    return [];
  }
}
function write(items: CartItem[]) {
  localStorage.setItem(KEY, JSON.stringify(items));
  window.dispatchEvent(new Event("cart-changed"));
}

export const cart = {
  get: read,
  add(item: Omit<CartItem, "quantity">, qty = 1) {
    const items = read();
    const existing = items.find((i) => i.id === item.id);
    if (existing) {
      existing.quantity = Math.min(item.stock, existing.quantity + qty);
    } else {
      items.push({ ...item, quantity: Math.min(qty, item.stock) });
    }
    write(items);
  },
  setQty(id: string, qty: number) {
    const items = read().map((i) => (i.id === id ? { ...i, quantity: Math.max(1, Math.min(i.stock, qty)) } : i));
    write(items);
  },
  remove(id: string) {
    write(read().filter((i) => i.id !== id));
  },
  clear() {
    write([]);
  },
};

export function useCart() {
  const [items, setItems] = useState<CartItem[]>([]);
  useEffect(() => {
    setItems(cart.get());
    const handler = () => setItems(cart.get());
    window.addEventListener("cart-changed", handler);
    window.addEventListener("storage", handler);
    return () => {
      window.removeEventListener("cart-changed", handler);
      window.removeEventListener("storage", handler);
    };
  }, []);
  const total = items.reduce((s, i) => s + i.price * i.quantity, 0);
  const count = items.reduce((s, i) => s + i.quantity, 0);
  return { items, total, count };
}
