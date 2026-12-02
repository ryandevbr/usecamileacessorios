import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { ACTIVE_STORE_SLUG } from "@/config/store.config";
import type { Product, ProductCharacteristic, ProductListingType } from "@/types";

const supabaseUrl = (import.meta.env.VITE_SUPABASE_URL ?? "").trim();
const supabaseAnonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY ?? "").trim();

export const STORE_MEDIA_BUCKET = "store-media";

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    })
  : null;

export function requireSupabase(): SupabaseClient {
  if (!supabase) {
    throw new Error(
      "Supabase não configurado. Defina VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY no arquivo .env.",
    );
  }
  return supabase;
}

export const PRODUCT_SELECT_COLUMNS =
  "id, name, sku, category, material, price, sale_price, is_on_sale, sale_label, listing_type, rental_price, rental_period, image_url, description, active, featured, in_stock, characteristics, sizes";

export const PRODUCT_SELECT_COLUMNS_LEGACY =
  "id, name, sku, category, material, price, sale_price, is_on_sale, sale_label, image_url, description, active, featured, in_stock, characteristics";

export interface ProductRow {
  id: string;
  name?: string | null;
  sku?: string | null;
  category?: string | null;
  material?: string | null;
  price?: number | string | null;
  sale_price?: number | string | null;
  is_on_sale?: boolean | null;
  sale_label?: string | null;
  listing_type?: string | null;
  rental_price?: number | string | null;
  rental_period?: string | null;
  image_url?: string | null;
  images?: unknown;
  description?: string | null;
  active?: boolean | null;
  featured?: boolean | null;
  in_stock?: boolean | null;
  sold_out?: boolean | null;
  characteristics?: unknown;
  sizes?: unknown;
}

export function normalizeListingType(raw: unknown): ProductListingType {
  if (raw === "rental" || raw === "both") return raw;
  return "sale";
}

export function parseProductCharacteristics(raw: unknown): ProductCharacteristic[] {
  if (!Array.isArray(raw)) return [];
  const result: ProductCharacteristic[] = [];
  for (const item of raw) {
    if (typeof item === "string") {
      const clean = item.trim();
      if (clean) result.push({ attribute: "", value: clean });
      continue;
    }
    if (item != null && typeof item === "object") {
      const rec = item as { attribute?: unknown; label?: unknown; value?: unknown };
      const attribute =
        typeof rec.attribute === "string"
          ? rec.attribute
          : typeof rec.label === "string"
            ? rec.label
            : "";
      const value = typeof rec.value === "string" ? rec.value : "";
      result.push({ attribute, value });
    }
  }
  return result;
}

export function parseProductSizes(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const result: string[] = [];
  for (const item of raw) {
    if (typeof item !== "string") continue;
    const clean = item.trim();
    if (!clean || seen.has(clean)) continue;
    seen.add(clean);
    result.push(clean);
  }
  return result;
}

export function parseProductImages(rawImages: unknown, fallbackImageUrl?: string | null): string[] {
  const fromArray = Array.isArray(rawImages)
    ? rawImages
        .filter((item): item is string => typeof item === "string" && item.trim() !== "")
        .map((item) => item.trim())
    : [];
  if (fromArray.length > 0) return fromArray;
  const single = typeof fallbackImageUrl === "string" ? fallbackImageUrl.trim() : "";
  return single ? [single] : [];
}

export function mapProductRow(row: ProductRow): Product {
  const listingType = normalizeListingType(row.listing_type);
  const parsedPrice = Number(row.price ?? 0);
  const parsedSalePrice = Number(row.sale_price ?? 0);
  const parsedRentalPrice =
    row.rental_price != null &&
    Number.isFinite(Number(row.rental_price)) &&
    Number(row.rental_price) > 0
      ? Number(row.rental_price)
      : null;
  const imageUrl = typeof row.image_url === "string" ? row.image_url.trim() : "";
  const images = parseProductImages(row.images, imageUrl);
  const category =
    typeof row.category === "string" && row.category.trim() !== "" ? row.category.trim() : "Geral";
  const material = typeof row.material === "string" ? row.material.trim() : "";

  const mapped: Product = {
    id: String(row.id ?? ""),
    name: typeof row.name === "string" ? row.name : "",
    sku: typeof row.sku === "string" ? row.sku : "",
    category,
    material,
    price: Number.isFinite(parsedPrice) ? parsedPrice : 0,
    sale_price: Number.isFinite(parsedSalePrice) ? parsedSalePrice : 0,
    is_on_sale: Boolean(row.is_on_sale),
    sale_label: typeof row.sale_label === "string" ? row.sale_label : "",
    listing_type: listingType,
    rental_price: parsedRentalPrice,
    rental_period: typeof row.rental_period === "string" ? row.rental_period.trim() || null : null,
    image_url: imageUrl || images[0] || "",
    images,
    description: typeof row.description === "string" ? row.description : "",
    active: row.active !== false,
    featured: Boolean(row.featured),
    in_stock: row.in_stock !== false,
    characteristics: parseProductCharacteristics(row.characteristics),
    sizes: parseProductSizes(row.sizes),
  };
  if (typeof row.sold_out === "boolean") {
    mapped.sold_out = row.sold_out;
  }
  return mapped;
}

export function toProductPayload(product: Product, includeRental = true) {
  const listingType = normalizeListingType(product.listing_type);
  const rentalPrice =
    listingType !== "sale" && product.rental_price != null && Number(product.rental_price) > 0
      ? Number(product.rental_price)
      : null;
  const rentalPeriod =
    listingType !== "sale" && product.rental_period?.trim()
      ? product.rental_period.trim()
      : null;

  const safeCharacteristics = Array.isArray(product.characteristics) ? product.characteristics : [];

  const base = {
    id: product.id || crypto.randomUUID(),
    store_slug: ACTIVE_STORE_SLUG,
    name: (product.name ?? "").trim(),
    sku: (product.sku ?? "").trim(),
    category: (product.category ?? "").trim() || "Geral",
    material: (product.material ?? "").trim(),
    price: Number(product.price ?? 0),
    sale_price: product.is_on_sale
      ? Number(product.sale_price ?? 0)
      : Math.max(0, Number(product.sale_price || 0)),
    is_on_sale: Boolean(product.is_on_sale),
    sale_label: (product.sale_label ?? "").trim(),
    image_url: (product.image_url ?? "").trim(),
    description: (product.description ?? "").trim(),
    active: Boolean(product.active),
    featured: Boolean(product.featured),
    in_stock: Boolean(product.in_stock),
    characteristics: safeCharacteristics
      .map((item) => ({
        attribute: (item?.attribute ?? "").trim(),
        value: (item?.value ?? "").trim(),
      }))
      .filter((item) => item.attribute !== "" || item.value !== ""),
    sizes: parseProductSizes(product.sizes),
  };

  if (!includeRental) return base;
  return {
    ...base,
    listing_type: listingType,
    rental_price: rentalPrice,
    rental_period: rentalPeriod,
  };
}
