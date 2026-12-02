import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { CartDrawer } from "@/components/store/CartDrawer";
import { Header } from "@/components/store/Header";
import { Hero } from "@/components/store/Hero";
import { ProductCard } from "@/components/store/ProductCard";
import { ProductModal } from "@/components/store/ProductModal";
import {
  STORE_CONFIG,
  getPhysicalStore,
  getPhysicalStoreMapsUrl,
  hasActivePhysicalStore,
} from "@/config/store.config";
import { emptyStoreData } from "@/data/admin-defaults";
import type { Product } from "@/data/catalog";
import {
  normalizePhysicalStore,
  resolvePhysicalStoreMapsUrl,
} from "@/lib/physical-store";
import { StoreProvider, useStore } from "@/lib/store-context";
import { mapProductRow } from "@/lib/supabase";
import { normalizeStoreData } from "@/services/storeService";

describe("Storefront defensive normalization & undefined array safety", () => {
  it("normalizes Supabase ProductRow with missing/null arrays and strings", () => {
    const normalized = mapProductRow({
      id: "p-1",
      name: "Brinco Minimalista",
      sku: null,
      category: null,
      material: null,
      price: 79.9,
      sale_price: null,
      is_on_sale: false,
      sale_label: null,
      image_url: "https://example.com/brinco.jpg",
      images: undefined,
      description: null,
      active: true,
      featured: false,
      in_stock: true,
      characteristics: undefined,
      sizes: null,
    });

    expect(normalized.sizes).toEqual([]);
    expect(normalized.characteristics).toEqual([]);
    expect(normalized.images).toEqual(["https://example.com/brinco.jpg"]);
    expect(normalized.category).toBe("Geral");
    expect(normalized.material).toBe("");
  });

  it("renders Hero without crashing when banners and products are empty", () => {
    render(<Hero banners={[]} products={[]} />);
    expect(screen.getByRole("link", { name: "Explorar coleção" })).toBeInTheDocument();
  });

  it("allows adding a product without sizes directly to the cart from ProductCard and ProductModal", () => {
    const sizelessProduct = {
      id: "colar-sem-tamanho",
      name: "Colar Delicado",
      sku: "",
      category: "Geral",
      material: null,
      price: 99.9,
      sale_price: null,
      is_on_sale: false,
      sale_label: null,
      listing_type: "sale" as const,
      rental_price: null,
      rental_period: null,
      image_url: "https://example.com/colar.jpg",
      description: "Colar sem grade de tamanho",
      characteristics: undefined as unknown as string[],
      sizes: undefined as unknown as string[],
      active: true,
      featured: false,
      in_stock: true,
    } satisfies Product;

    function Harness() {
      const { cart } = useStore();
      return (
        <>
          <div data-testid="cart-count">{cart.reduce((s, i) => s + i.qty, 0)}</div>
          <ProductCard p={sizelessProduct} onOpen={onOpen} />
          <CartDrawer products={[sizelessProduct]} />
        </>
      );
    }

    const onOpen = vi.fn();
    const onClose = vi.fn();

    const { rerender } = render(
      <StoreProvider>
        <Harness />
      </StoreProvider>,
    );

    // Click from ProductCard (no size selected, sizes undefined/empty)
    fireEvent.click(screen.getByRole("button", { name: "Adicionar à sacola" }));
    expect(screen.getByTestId("cart-count")).toHaveTextContent("1");

    // Open ProductModal and add directly without selecting a size
    rerender(
      <StoreProvider>
        <Harness />
        <ProductModal p={sizelessProduct} onClose={onClose} />
      </StoreProvider>,
    );

    fireEvent.click(screen.getByRole("button", { name: "Adicionar à sacola" }));
    expect(screen.getByTestId("cart-count")).toHaveTextContent("2");
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("renders light announcement bar, primary sticky header, free-ratio /logo.png, and falls back to store name on error", () => {
    const { container } = render(
      <StoreProvider>
        <Header onSearch={vi.fn()} onFavorites={vi.fn()} />
      </StoreProvider>,
    );

    const announcementBar = container.querySelector("div.bg-background.border-b.border-border.text-foreground");
    expect(announcementBar).toBeInTheDocument();

    const header = container.querySelector("header");
    expect(header).toHaveClass("bg-primary", "text-primary-foreground");

    const logo = screen.getByRole("img", { name: STORE_CONFIG.name });
    expect(logo).toHaveAttribute("src", "/logo.png");
    expect(logo).toHaveClass("object-contain", "w-auto");
    expect(logo.className).not.toMatch(/rounded-full|aspect-square|overflow-hidden/);
    expect(screen.queryByText(STORE_CONFIG.name)).not.toBeInTheDocument();

    fireEvent.error(logo);
    expect(screen.queryByRole("img", { name: STORE_CONFIG.name })).not.toBeInTheDocument();
    expect(screen.getByText(STORE_CONFIG.name)).toBeInTheDocument();
  });

  it("handles undefined/null/partial physicalStore safely without throwing on mapsUrl", () => {
    expect(getPhysicalStore({ physicalStore: undefined })).toEqual({
      active: false,
      title: "",
      address: "",
      cityState: "",
      hours: "",
      mapsQuery: "",
      mapsUrl: "",
    });
    expect(hasActivePhysicalStore({ physicalStore: undefined })).toBe(false);

    // 0-arg, undefined, null, and partial store calls must never throw TypeError on mapsUrl
    expect(getPhysicalStoreMapsUrl()).toMatch(/^https:\/\/www\.google\.com\/maps/);
    expect(getPhysicalStoreMapsUrl(undefined)).toMatch(/^https:\/\/www\.google\.com\/maps/);
    expect(getPhysicalStoreMapsUrl(null)).toMatch(/^https:\/\/www\.google\.com\/maps/);
    expect(
      getPhysicalStoreMapsUrl({
        active: true,
        title: "Loja Centro",
        address: "Av. Paulista, 1000",
        cityState: "São Paulo • SP",
      }),
    ).toContain("Av.%20Paulista%2C%201000");
    expect(
      resolvePhysicalStoreMapsUrl({
        active: true,
        mapsUrl: "https://maps.app.goo.gl/xyz",
      }),
    ).toBe("https://maps.app.goo.gl/xyz");

    // Merging remote store data with undefined/null physicalStore must preserve a valid object
    const merged = normalizeStoreData(
      { physicalStore: undefined },
      { ...emptyStoreData, physicalStore: normalizePhysicalStore({ active: false }) },
    );
    expect(merged.physicalStore).toBeDefined();
    expect(typeof merged.physicalStore?.mapsUrl).toBe("string");

    // Hero must render safely even with physicalStore: null or partial physicalStore without mapsUrl
    render(<Hero banners={[]} products={[]} physicalStore={null} />);
    render(
      <Hero
        banners={[]}
        products={[]}
        physicalStore={{
          active: true,
          title: "Loja Teste",
          address: "Rua das Flores, 50",
          cityState: "Curitiba • PR",
        }}
      />,
    );
    expect(screen.getByRole("link", { name: /Rua das Flores, 50/ })).toHaveAttribute(
      "href",
      expect.stringContaining("https://www.google.com/maps/search/"),
    );
  });
});
