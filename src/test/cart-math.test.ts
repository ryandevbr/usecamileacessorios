import { describe, expect, it } from "vitest";
import { cartTotals, couponPercent, unitPrice } from "@/lib/cart-math";
import { PRODUCTS } from "@/data/catalog";

const p = (id: string) => PRODUCTS.find((x) => x.id === id)!;

describe("regras da sacola", () => {
  it("PRIMEIRACOMPRA dá 10% (sem diferenciar maiúsculas)", () => {
    expect(couponPercent(" primeiracompra ", { PRIMEIRACOMPRA: 10 })).toBe(10);
    expect(couponPercent("XYZ", { PRIMEIRACOMPRA: 10 })).toBe(0);
  });
  it("usa preço promocional quando is_on_sale", () => {
    expect(unitPrice(p("vestido-linho-areia"))).toBe(229.9);
  });
  it("aplica desconto sobre o subtotal", () => {
    const t = cartTotals([{ id: "colar-ponto-luz", size: "Único", qty: 2 }], PRODUCTS, 10);
    expect(t.subtotal).toBeCloseTo(179.8);
    expect(t.discount).toBeCloseTo(17.98);
    expect(t.total).toBeCloseTo(161.82);
  });
});
