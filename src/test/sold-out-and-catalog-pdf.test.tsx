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
  applySoldOutPrefix,
  cleanProductDescription,
  isProductSoldOut,
  toggleProductSoldOut,
} from "@/utils/productStatus";
import {
  filterCatalogProducts,
  generateCatalogPdf,
  parseColorToRgb,
} from "@/utils/generateCatalogPdf";
import { CatalogPdfModal } from "@/components/admin/CatalogPdfModal";
import { loadStore, saveStore } from "@/services/storeService";

const PRODUCTS: Product[] = [
  {
    id: "item-a",
    name: "Colar Veneziana",
    sku: "SKU001",
    category: "Colares",
    material: "Prata 925",
    price: 119.9,
    sale_price: 89.9,
    is_on_sale: true,
    sale_label: "OFERTA",
    image_url: "",
    description: "Peça delicada em prata 925.",
    active: true,
    featured: true,
    in_stock: true,
    characteristics: [],
    sizes: [],
  },
  {
    id: "item-b",
    name: "Anel Solitário",
    sku: "SKU002",
    category: "Anéis",
    material: "Prata 925",
    price: 79.9,
    sale_price: 0,
    is_on_sale: false,
    sale_label: "",
    image_url: "",
    description: "[ESGOTADO] Anel clássico brilhante.",
    active: true,
    featured: false,
    in_stock: true,
    characteristics: [],
    sizes: [],
  },
];

describe("Sold-out status helpers & Catalog PDF generator", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
    const base = loadStore();
    saveStore({ ...base, products: structuredClone(PRODUCTS) });
    Object.defineProperty(URL, "createObjectURL", {
      value: vi.fn(() => "blob:mock-pdf"),
      writable: true,
    });
    Object.defineProperty(URL, "revokeObjectURL", {
      value: vi.fn(),
      writable: true,
    });
  });

  it("detects sold_out boolean, soldOut camelCase, and [ESGOTADO] description prefix cleanly", () => {
    expect(isProductSoldOut({ sold_out: true })).toBe(true);
    expect(isProductSoldOut({ soldOut: true })).toBe(true);
    expect(isProductSoldOut({ description: "[ESGOTADO] Peça linda" })).toBe(true);
    expect(isProductSoldOut({ description: "Peça normal" })).toBe(false);

    expect(cleanProductDescription("[ESGOTADO] Peça linda")).toBe("Peça linda");
    expect(applySoldOutPrefix("Peça linda", true)).toBe("[ESGOTADO] Peça linda");
    expect(applySoldOutPrefix("[ESGOTADO] Peça linda", false)).toBe("Peça linda");
  });

  it("toggles sold-out state in localStorage fallback", async () => {
    const first = PRODUCTS[0]!;
    const res1 = await toggleProductSoldOut(first);
    expect(res1.nextSoldOut).toBe(true);
    const updated1 = loadStore().products.find((p) => p.id === first.id);
    expect(isProductSoldOut(updated1)).toBe(true);

    const res2 = await toggleProductSoldOut(updated1!);
    expect(res2.nextSoldOut).toBe(false);
    const updated2 = loadStore().products.find((p) => p.id === first.id);
    expect(isProductSoldOut(updated2)).toBe(false);
    expect(updated2?.description).toBe("Peça delicada em prata 925.");
  });

  it("filters catalog products and generates a valid A4 PDF Blob", async () => {
    expect(parseColorToRgb("#C91E7C")).toEqual([201, 30, 124]);
    expect(filterCatalogProducts(PRODUCTS, "all", false).map((p) => p.id)).toEqual(["item-a"]);
    expect(filterCatalogProducts(PRODUCTS, "all", true).map((p) => p.id)).toEqual([
      "item-a",
      "item-b",
    ]);
    expect(filterCatalogProducts(PRODUCTS, "Anéis", true).map((p) => p.id)).toEqual(["item-b"]);

    const pdfResult = await generateCatalogPdf({
      products: PRODUCTS,
      storeName: "Use Camile",
      storeUrl: "https://usecamile.vercel.app/",
      logoUrl: "",
      includeSoldOut: true,
      showPrices: true,
      selectedCategory: "all",
    });

    expect(pdfResult.blob).toBeInstanceOf(Blob);
    expect(pdfResult.blob.size).toBeGreaterThan(500);
    expect(pdfResult.filename).toMatch(/^catalogo-.*\.pdf$/);
    expect(pdfResult.productCount).toBe(2);
  });

  it("renders CatalogPdfModal with live count updates and share/download actions", async () => {
    const shareMock = vi.fn().mockResolvedValue(undefined);
    const canShareMock = vi.fn().mockReturnValue(true);
    Object.defineProperty(navigator, "share", { value: shareMock, configurable: true });
    Object.defineProperty(navigator, "canShare", { value: canShareMock, configurable: true });

    render(
      <CatalogPdfModal
        open={true}
        products={PRODUCTS}
        categories={["Colares", "Anéis"]}
        storeName="Use Camile"
        storeUrl="usecamile.vercel.app"
        logoUrl=""
        onClose={vi.fn()}
      />,
    );

    expect(screen.getByText(/produto será incluído no PDF/i)).toBeInTheDocument();

    fireEvent.click(screen.getByLabelText(/Incluir produtos esgotados/i));
    expect(screen.getByText(/produtos serão incluídos no PDF/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Compartilhar PDF/i }));
    await waitFor(() => {
      expect(shareMock).toHaveBeenCalledTimes(1);
    });
  });
});
