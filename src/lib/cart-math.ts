import type { Product } from "@/data/catalog";
import { isLightColor } from "@/lib/store-theme";

export interface CartItem { id: string; size: string; qty: number }

/** Preço efetivo: aluguel usa rental_price; promoção usa sale_price. */
export function unitPrice(p: Product): number {
  if (p.listing_type === "rental" && p.rental_price != null) return p.rental_price;
  if (p.is_on_sale && p.sale_price != null && p.sale_price > 0) return p.sale_price;
  return Number.isFinite(p.price) ? p.price : 0;
}

export function couponPercent(
  code: string,
  coupons: Record<string, number> | null | undefined,
): number {
  if (!coupons || typeof coupons !== "object") return 0;
  return coupons[(code ?? "").trim().toUpperCase()] ?? 0;
}

export function cartTotals(
  items: CartItem[] | null | undefined,
  products: Product[] | null | undefined,
  percent: number,
) {
  const safeItems = Array.isArray(items) ? items : [];
  const safeProducts = Array.isArray(products) ? products : [];
  const safePercent = Number.isFinite(percent) ? percent : 0;
  const subtotal = safeItems.reduce((s, it) => {
    const p = safeProducts.find((x) => x.id === it.id);
    return p ? s + unitPrice(p) * it.qty : s;
  }, 0);
  const discount = Math.round(subtotal * safePercent) / 100;
  return { subtotal, discount, total: subtotal - discount };
}

export const brl = (n: number) =>
  (Number.isFinite(n) ? n : 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

/** Texto preto ou branco conforme luminância/contraste WCAG da cor hex. */
export function readableOn(hex: string | null | undefined): "light" | "dark" {
  return isLightColor(hex) ? "dark" : "light";
}
