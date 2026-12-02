import { describe, expect, it } from "vitest";
import { mapProductRow, normalizeListingType, toProductPayload, type ProductRow } from "@/lib/supabase";

const baseRow: ProductRow = {
  id: "prod-1",
  name: "Vestido Longo Festa",
  sku: "VES-01",
  category: "Vestidos",
  material: "Seda",
  price: 599.9,
  sale_price: 0,
  is_on_sale: false,
  sale_label: "",
  image_url: "https://example.com/1.webp",
  description: "Vestido elegante para festas.",
  active: true,
  featured: true,
  in_stock: true,
  characteristics: [],
  sizes: ["P", "M"],
};

describe("rental support", () => {
  it("defaults missing or invalid listing_type to sale for full backwards compatibility", () => {
    expect(normalizeListingType(undefined)).toBe("sale");
    expect(normalizeListingType(null)).toBe("sale");
    expect(normalizeListingType("unknown")).toBe("sale");

    const mapped = mapProductRow(baseRow);
    expect(mapped.listing_type).toBe("sale");
    expect(mapped.rental_price).toBeNull();
    expect(mapped.rental_period).toBeNull();
  });

  it("maps rental and both listing types with rental_price and rental_period", () => {
    const rentalMapped = mapProductRow({
      ...baseRow,
      price: 0,
      listing_type: "rental",
      rental_price: 180,
      rental_period: "Por evento",
    });
    expect(rentalMapped.listing_type).toBe("rental");
    expect(rentalMapped.rental_price).toBe(180);
    expect(rentalMapped.rental_period).toBe("Por evento");

    const bothMapped = mapProductRow({
      ...baseRow,
      listing_type: "both",
      rental_price: "220.50",
      rental_period: "3 dias",
    });
    expect(bothMapped.listing_type).toBe("both");
    expect(bothMapped.rental_price).toBe(220.5);
    expect(bothMapped.rental_period).toBe("3 dias");

    const payload = toProductPayload(bothMapped, true);
    expect(payload).toMatchObject({
      listing_type: "both",
      rental_price: 220.5,
      rental_period: "3 dias",
    });

    const legacyPayload = toProductPayload(bothMapped, false);
    expect("listing_type" in legacyPayload).toBe(false);
    expect("rental_price" in legacyPayload).toBe(false);
  });
});
