import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Product } from "@/data/catalog";

vi.mock("sonner", () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
    info: vi.fn(),
  },
}));

vi.mock("@/lib/supabase", async () => {
  const actual = await vi.importActual<typeof import("@/lib/supabase")>("@/lib/supabase");
  return {
    ...actual,
    isSupabaseConfigured: false,
    supabase: null,
  };
});

import {
  BulkPromoPanel,
  calculateDiscountedPrice,
  computeEligiblePromoItems,
} from "@/components/admin/BulkPromoPanel";
import { loadStore, saveStore } from "@/services/storeService";

const PRODUCTS: Product[] = [
  {
    id: "p1",
    name: "Colar Veneziana",
    sku: "SKU001",
    category: "Colares",
    material: "Prata 925",
    price: 99.9,
    sale_price: 0,
    is_on_sale: false,
    sale_label: "",
    image_url: "/logo.png",
    description: "",
    active: true,
    featured: true,
    in_stock: true,
    characteristics: [],
    sizes: [],
  },
  {
    id: "p2",
    name: "Anel Solitário",
    sku: "SKU002",
    category: "Anéis",
    material: "Prata 925",
    price: 200,
    sale_price: 160,
    is_on_sale: true,
    sale_label: "20% OFF",
    image_url: "/logo.png",
    description: "",
    active: true,
    featured: false,
    in_stock: true,
    characteristics: [],
    sizes: [],
  },
  {
    id: "p3",
    name: "Brinco Mini",
    sku: "SKU003",
    category: "Brincos",
    material: "Semijoia",
    price: 12,
    sale_price: 0,
    is_on_sale: false,
    sale_label: "",
    image_url: "/logo.png",
    description: "",
    active: true,
    featured: false,
    in_stock: true,
    characteristics: [],
    sizes: [],
  },
];

describe("BulkPromoPanel", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
    const base = loadStore();
    saveStore({ ...base, products: structuredClone(PRODUCTS) });
    vi.spyOn(window, "confirm").mockReturnValue(true);
  });

  it("calculates psychological ,90 rounding only when >= 10 and < basePrice", () => {
    expect(calculateDiscountedPrice(99.9, 20, true)).toBe(79.9);
    expect(calculateDiscountedPrice(99.9, 20, false)).toBe(79.92);
    // 12 * 0.8 = 9.60 (< 10 => keeps 2 decimals instead of rounding to ,90)
    expect(calculateDiscountedPrice(12, 20, true)).toBe(9.6);
    // 100 * 0.8 = 80 => 80.90 < 100
    expect(calculateDiscountedPrice(100, 20, true)).toBe(80.9);
    // 11 * 0.9 = 9.90 (< 10 => keeps 9.90)
    expect(calculateDiscountedPrice(11, 10, true)).toBe(9.9);
  });

  it("filters by category and maxPrice using basePrice without double-discounting", () => {
    const all = computeEligiblePromoItems(PRODUCTS, 20, "", null, true);
    expect(all).toHaveLength(3);

    const byCat = computeEligiblePromoItems(PRODUCTS, 20, "Colares", null, true);
    expect(byCat.map((x) => x.product.id)).toEqual(["p1"]);

    const byMax = computeEligiblePromoItems(PRODUCTS, 20, "", 150, true);
    expect(byMax.map((x) => x.product.id)).toEqual(["p1", "p3"]);
  });

  it("updates live preview, applies bulk discount and ends active promotions cleanly", async () => {
    const onUpdated = vi.fn().mockResolvedValue(undefined);
    render(
      <BulkPromoPanel
        products={PRODUCTS}
        categories={["Colares", "Anéis", "Brincos"]}
        onProductsUpdated={onUpdated}
      />,
    );

    expect(screen.getByText(/3 de 3 produtos/i)).toBeInTheDocument();
    expect(screen.getByText(/Colar Veneziana/i)).toBeInTheDocument();
    expect(screen.getByText(/1 produto em promoção ativa/i)).toBeInTheDocument();

    // Preset 30% + max price 150 -> filters p1 and p3
    fireEvent.click(screen.getByRole("button", { name: "30%" }));
    fireEvent.change(screen.getByLabelText(/Preço máximo do produto/i), {
      target: { value: "150" },
    });

    expect(screen.getByText(/2 de 3 produtos/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Aplicar Desconto em 2 Produtos/i }));

    await waitFor(() => {
      expect(onUpdated).toHaveBeenCalledTimes(1);
    });

    const afterApply = loadStore().products;
    const p1 = afterApply.find((p) => p.id === "p1");
    const p2 = afterApply.find((p) => p.id === "p2");
    const p3 = afterApply.find((p) => p.id === "p3");
    expect(p1?.is_on_sale).toBe(true);
    expect(p1?.price).toBe(99.9);
    expect(p1?.sale_price).toBe(69.9);
    expect(p1?.sale_label).toBe("30% OFF");
    // p2 was above maxPrice 150 -> untouched
    expect(p2?.sale_price).toBe(160);
    // p3 (12 * 0.7 = 8.40 < 10 -> 8.4)
    expect(p3?.is_on_sale).toBe(true);
    expect(p3?.sale_price).toBe(8.4);

    // End promotion restores original price and disables is_on_sale
    fireEvent.click(screen.getByRole("button", { name: /Encerrar Promoção/i }));
    await waitFor(() => {
      expect(onUpdated).toHaveBeenCalledTimes(2);
    });

    const afterEnd = loadStore().products;
    const p2Restored = afterEnd.find((p) => p.id === "p2");
    expect(p2Restored?.is_on_sale).toBe(false);
    expect(p2Restored?.price).toBe(200);
    expect(p2Restored?.sale_price).toBe(0);
  });
});
