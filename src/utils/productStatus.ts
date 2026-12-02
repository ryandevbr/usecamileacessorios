import { ACTIVE_STORE_SLUG } from "@/config/store.config";
import type { Product } from "@/data/catalog";
import { isSupabaseConfigured, supabase } from "@/lib/supabase";
import { loadStore, saveStore } from "@/services/storeService";

export const SOLD_OUT_PREFIX = "[ESGOTADO] ";

export interface SoldOutProductLike {
  sold_out?: boolean | null | undefined;
  soldOut?: boolean | null | undefined;
  description?: string | null | undefined;
}

export function isProductSoldOut(product: SoldOutProductLike | null | undefined): boolean {
  if (!product) return false;
  return Boolean(
    product.sold_out ||
      product.soldOut ||
      (product.description ?? "").trim().startsWith("[ESGOTADO]"),
  );
}

export function cleanProductDescription(description?: string | null): string {
  return String(description ?? "").replace(/^\[ESGOTADO\]\s*/i, "");
}

export function applySoldOutPrefix(
  description: string | undefined | null,
  soldOut: boolean,
): string {
  const clean = cleanProductDescription(description).trimStart();
  if (!soldOut) return clean;
  return clean ? `${SOLD_OUT_PREFIX}${clean}` : "[ESGOTADO]";
}

function isMissingSoldOutColumnError(err: { code?: string | null; message?: string | null }): boolean {
  const code = String(err.code ?? "").toUpperCase();
  const message = String(err.message ?? "").toLowerCase();
  return (
    code === "42703" ||
    code === "PGRST204" ||
    message.includes("sold_out") ||
    message.includes("schema cache")
  );
}

export async function toggleProductSoldOut(
  product: Product,
): Promise<{ nextSoldOut: boolean; usedDescriptionFallback: boolean }> {
  const nextSoldOut = !isProductSoldOut(product);
  const nextDescription = applySoldOutPrefix(product.description, nextSoldOut);
  const hadPrefix = (product.description ?? "").trim().startsWith("[ESGOTADO]");

  if (isSupabaseConfigured && supabase) {
    const updatePayload: Record<string, unknown> = { sold_out: nextSoldOut };
    if (!nextSoldOut && hadPrefix) {
      updatePayload["description"] = cleanProductDescription(product.description);
    }

    const { error } = await supabase
      .from("products")
      .update(updatePayload)
      .eq("id", product.id)
      .eq("store_slug", ACTIVE_STORE_SLUG);

    if (!error) {
      return { nextSoldOut, usedDescriptionFallback: false };
    }

    if (!isMissingSoldOutColumnError(error)) {
      throw new Error(`Erro ao atualizar status esgotado: ${error.message}`);
    }

    const { error: fallbackError } = await supabase
      .from("products")
      .update({ description: nextDescription })
      .eq("id", product.id)
      .eq("store_slug", ACTIVE_STORE_SLUG);

    if (fallbackError) {
      throw new Error(`Erro ao atualizar status esgotado: ${fallbackError.message}`);
    }

    return { nextSoldOut, usedDescriptionFallback: true };
  }

  // Fallback local (localStorage) quando Supabase não está configurado
  const current = loadStore();
  const nextProducts = current.products.map((item) =>
    item.id === product.id
      ? {
          ...item,
          sold_out: nextSoldOut,
          description: nextDescription,
        }
      : item,
  );
  saveStore({ ...current, products: nextProducts });
  return { nextSoldOut, usedDescriptionFallback: false };
}
