import { Gift, Minus, Plus, Trash2 } from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import {
  STORE_CONFIG,
  getGiftLabel,
  getGiftThreshold,
  getStoreCoupons,
  getWhatsappUrl,
} from "@/config/store.config";
import { PRODUCTS, type Product } from "@/data/catalog";
import { brl, cartTotals, couponPercent, unitPrice } from "@/lib/cart-math";
import { useStore } from "@/lib/store-context";
import type { Coupon } from "@/types";

interface CartDrawerProps {
  products?: Product[] | undefined;
  remoteCoupons?: Coupon[] | undefined;
}

export function CartDrawer({ products = PRODUCTS, remoteCoupons }: CartDrawerProps) {
  const { cart, cartOpen, setCartOpen, setQty } = useStore();
  const [code, setCode] = useState("");
  const [applied, setApplied] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [city, setCity] = useState("");

  const safeCart = Array.isArray(cart) ? cart : [];
  const safeProducts = Array.isArray(products) ? products : [];
  const safeRemoteCoupons = Array.isArray(remoteCoupons) ? remoteCoupons : [];
  const fallbackCoupons = getStoreCoupons();

  const appliedCouponObj = useMemo(() => {
    if (!applied || safeRemoteCoupons.length === 0) return null;
    const normalized = applied.trim().toUpperCase();
    return safeRemoteCoupons.find((c) => c?.active && c.code.toUpperCase() === normalized) ?? null;
  }, [applied, safeRemoteCoupons]);

  const baseTotals = cartTotals(safeCart, safeProducts, 0);

  const { discount, total, couponLabel } = useMemo(() => {
    if (!applied) {
      return { discount: 0, total: baseTotals.subtotal, couponLabel: "" };
    }

    if (safeRemoteCoupons.length > 0) {
      const c = appliedCouponObj;
      if (!c) return { discount: 0, total: baseTotals.subtotal, couponLabel: "" };
      const today = new Date().toISOString().slice(0, 10);
      if (c.expires_at && c.expires_at < today) {
        return { discount: 0, total: baseTotals.subtotal, couponLabel: "" };
      }
      const eligible = safeCart.reduce((sum, it) => {
        const p = safeProducts.find((x) => x.id === it.id);
        if (!p) return sum;
        if (!c.allow_on_sale && p.is_on_sale) return sum;
        return sum + unitPrice(p) * it.qty;
      }, 0);
      if (eligible <= 0 || eligible < c.min_order_value) {
        return { discount: 0, total: baseTotals.subtotal, couponLabel: "" };
      }
      const rawDiscount =
        c.type === "percent" ? (eligible * c.value) / 100 : Math.min(eligible, c.value);
      const rounded = Math.round(rawDiscount * 100) / 100;
      const label = c.type === "percent" ? `-${c.value}%` : `-${brl(c.value)}`;
      return {
        discount: rounded,
        total: Math.max(0, Math.round((baseTotals.subtotal - rounded) * 100) / 100),
        couponLabel: label,
      };
    }

    const pct = couponPercent(applied, fallbackCoupons);
    const t = cartTotals(safeCart, safeProducts, pct);
    return {
      discount: t.discount,
      total: t.total,
      couponLabel: pct > 0 ? `-${pct}%` : "",
    };
  }, [applied, appliedCouponObj, baseTotals.subtotal, fallbackCoupons, safeCart, safeProducts, safeRemoteCoupons.length]);

  const goal = getGiftThreshold();
  const giftLabel = getGiftLabel();
  const progress = goal > 0 ? Math.min(100, (baseTotals.subtotal / goal) * 100) : 100;

  const apply = () => {
    const normalized = code.trim().toUpperCase().replace(/\s+/g, "");
    if (!normalized) {
      toast.error("Informe um cupom.");
      return;
    }

    if (safeRemoteCoupons.length > 0) {
      const found = safeRemoteCoupons.find(
        (c) => c?.active && c.code.toUpperCase() === normalized,
      );
      if (!found) {
        toast.error("Cupom inválido");
        return;
      }
      const today = new Date().toISOString().slice(0, 10);
      if (found.expires_at && found.expires_at < today) {
        toast.error("Este cupom expirou.");
        return;
      }
      if (found.min_order_value > 0 && baseTotals.subtotal < found.min_order_value) {
        toast.error(`Pedido mínimo de ${brl(found.min_order_value)} para este cupom.`);
        return;
      }
      setApplied(normalized);
      toast.success("Cupom aplicado!");
      return;
    }

    if (couponPercent(normalized, fallbackCoupons) > 0) {
      setApplied(normalized);
      toast.success("Cupom aplicado!");
    } else {
      toast.error("Cupom inválido");
    }
  };

  const checkout = () => {
    const lines = safeCart
      .map((it) => {
        const p = safeProducts.find((x) => x.id === it.id);
        if (!p) return "";
        const sizeText = it.size ? ` (Tam. ${it.size})` : "";
        return `• ${it.qty}x ${p.name}${sizeText} — ${brl(unitPrice(p) * it.qty)}`;
      })
      .filter(Boolean);
    const msg = [
      `Olá, ${STORE_CONFIG.name}! Gostaria de finalizar meu pedido:`,
      "",
      ...lines,
      "",
      `Subtotal: ${brl(baseTotals.subtotal)}`,
      ...(discount > 0 ? [`Cupom ${applied} (${couponLabel}): -${brl(discount)}`] : []),
      ...(baseTotals.subtotal >= goal ? [`🎁 ${giftLabel} desbloqueado`] : []),
      `*Total estimado: ${brl(total)}*`,
      ...(name ? ["", `Nome: ${name}`] : []),
      ...(city ? [`Cidade/CEP: ${city}`] : []),
    ].join("\n");
    window.open(getWhatsappUrl(msg), "_blank");
  };

  return (
    <Sheet open={cartOpen} onOpenChange={setCartOpen}>
      <SheetContent className="flex w-full flex-col gap-0 p-0 sm:max-w-md">
        <div className="border-b border-border p-5">
          <SheetTitle className="font-display text-2xl font-medium">Minha Sacola</SheetTitle>
          <div className="mt-4 rounded-lg bg-surface p-3">
            <p className="flex items-center gap-2 text-xs text-foreground">
              <Gift className="size-4 text-primary" />
              {baseTotals.subtotal >= goal ? (
                <span>
                  <b>{giftLabel}</b> desbloqueado! 🎉
                </span>
              ) : (
                <span>
                  Faltam <b>{brl(goal - baseTotals.subtotal)}</b> para ganhar um{" "}
                  {giftLabel.toLowerCase()} (acima de {brl(goal)})
                </span>
              )}
            </p>
            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-border">
              <div className="h-full bg-primary transition-all" style={{ width: `${progress}%` }} />
            </div>
          </div>
        </div>
        <div className="flex-1 overflow-y-auto p-5">
          {safeCart.length === 0 ? (
            <p className="py-16 text-center text-sm text-muted-foreground">
              Sua sacola está vazia.
            </p>
          ) : (
            <ul className="space-y-4">
              {safeCart.map((it) => {
                const p = safeProducts.find((x) => x.id === it.id);
                if (!p) return null;
                const coverImage =
                  p.image_url || (Array.isArray(p.images) ? p.images[0] : "") || "";
                return (
                  <li
                    key={`${it.id}::${it.size}`}
                    className="grid grid-cols-[64px_minmax(0,1fr)_auto] gap-3"
                  >
                    {coverImage ? (
                      <img
                        src={coverImage}
                        alt={p.name}
                        className="aspect-[3/4] w-16 rounded-md object-cover"
                      />
                    ) : (
                      <div className="aspect-[3/4] w-16 rounded-md bg-surface" />
                    )}
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium">{p.name}</p>
                      {it.size && (
                        <p className="text-xs text-muted-foreground">Tamanho: {it.size}</p>
                      )}
                      <div className="mt-2 inline-flex items-center rounded-md border border-border">
                        <button
                          aria-label="Diminuir"
                          onClick={() => setQty(it.id, it.size, it.qty - 1)}
                          className="p-1.5"
                        >
                          <Minus className="size-3" />
                        </button>
                        <span className="w-6 text-center text-xs">{it.qty}</span>
                        <button
                          aria-label="Aumentar"
                          onClick={() => setQty(it.id, it.size, it.qty + 1)}
                          className="p-1.5"
                        >
                          <Plus className="size-3" />
                        </button>
                      </div>
                    </div>
                    <div className="flex flex-col items-end justify-between">
                      <span className="text-sm font-semibold">
                        {brl(unitPrice(p) * it.qty)}
                      </span>
                      <button
                        aria-label="Remover"
                        onClick={() => setQty(it.id, it.size, 0)}
                        className="text-muted-foreground hover:text-destructive"
                      >
                        <Trash2 className="size-4" />
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
        {safeCart.length > 0 && (
          <div className="space-y-3 border-t border-border p-5">
            <div className="flex gap-2">
              <input
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="Cupom de desconto"
                className="min-w-0 flex-1 rounded-md border border-input px-3 py-2 text-sm uppercase outline-hidden focus:border-foreground"
              />
              <button
                onClick={apply}
                className="rounded-md border border-foreground px-4 text-sm font-medium"
              >
                Aplicar
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Seu nome"
                className="min-w-0 flex-1 rounded-md border border-input px-3 py-2 text-sm outline-hidden focus:border-foreground"
              />
              <input
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="Cidade / CEP"
                className="min-w-0 flex-1 rounded-md border border-input px-3 py-2 text-sm outline-hidden focus:border-foreground"
              />
            </div>
            <div className="space-y-1 text-sm">
              <div className="flex justify-between text-muted-foreground">
                <span>Subtotal</span>
                <span>{brl(baseTotals.subtotal)}</span>
              </div>
              {discount > 0 && (
                <div className="flex justify-between text-primary">
                  <span>
                    Cupom {applied} ({couponLabel})
                  </span>
                  <span>-{brl(discount)}</span>
                </div>
              )}
              <div className="flex justify-between text-base font-semibold">
                <span>Total estimado</span>
                <span>{brl(total)}</span>
              </div>
            </div>
            <button
              onClick={checkout}
              className="w-full rounded-md bg-whatsapp py-3.5 text-sm font-semibold text-whatsapp-foreground transition hover:opacity-90"
            >
              Finalizar pedido no WhatsApp
            </button>
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
}
