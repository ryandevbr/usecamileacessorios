import { useMemo, useState } from "react";
import { ChevronDown, ChevronUp, Loader2, RotateCcw, Tag, Zap } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { ACTIVE_STORE_SLUG } from "@/config/store.config";
import { money } from "@/data/admin-defaults";
import type { Product } from "@/types";
import { isSupabaseConfigured, supabase } from "@/lib/supabase";
import { mergeOptionValues, optionLookupKey } from "@/services/catalogOptionsService";
import { loadStore, saveStore } from "@/services/storeService";

export interface BulkPromoPanelProps {
  products: Product[];
  categories: string[];
  onProductsUpdated: () => Promise<void> | void;
  defaultExpanded?: boolean;
}

export interface PromoPreviewItem {
  product: Product;
  basePrice: number;
  newPrice: number;
}

const DISCOUNT_PRESETS = [10, 15, 20, 30, 50] as const;

export function getProductBasePrice(product: Product): number {
  const legacyOriginal = (product as Product & { original_price?: number | null }).original_price;
  if (
    typeof legacyOriginal === "number" &&
    Number.isFinite(legacyOriginal) &&
    legacyOriginal > Number(product.price)
  ) {
    return Number(legacyOriginal);
  }
  return Math.max(0, Number(product.price) || 0);
}

export function isProductOnPromo(product: Product): boolean {
  return Boolean(
    product.is_on_sale &&
      Number(product.sale_price) > 0 &&
      Number(product.sale_price) < getProductBasePrice(product),
  );
}

export function calculateDiscountedPrice(
  basePrice: number,
  discountPercent: number,
  roundTo90: boolean,
): number {
  const safeBase = Math.max(0, Number(basePrice) || 0);
  const safePercent = Math.min(90, Math.max(1, Number(discountPercent) || 0));
  const raw = safeBase * (1 - safePercent / 100);

  let next = Number(raw.toFixed(2));
  if (roundTo90) {
    const candidate = Number((Math.floor(raw) + 0.9).toFixed(2));
    if (candidate >= 10 && candidate < safeBase) {
      next = candidate;
    }
  }

  next = Math.max(0.01, next);
  if (next >= safeBase && safeBase > 0.01) {
    next = Number((safeBase - 0.01).toFixed(2));
  }
  return next;
}

export function computeEligiblePromoItems(
  products: Product[],
  discountPercent: number,
  categoryFilter: string,
  maxPrice: number | null,
  roundTo90: boolean,
): PromoPreviewItem[] {
  if (!Number.isFinite(discountPercent) || discountPercent < 1 || discountPercent > 90) {
    return [];
  }

  const normalizedCategory = categoryFilter.trim() ? optionLookupKey(categoryFilter) : "";
  const hasMaxPrice = maxPrice !== null && Number.isFinite(maxPrice) && maxPrice > 0;

  const result: PromoPreviewItem[] = [];
  for (const product of products) {
    const basePrice = getProductBasePrice(product);
    if (basePrice <= 0.01) continue;

    if (normalizedCategory && optionLookupKey(product.category) !== normalizedCategory) {
      continue;
    }

    if (hasMaxPrice && basePrice > maxPrice) {
      continue;
    }

    const newPrice = calculateDiscountedPrice(basePrice, discountPercent, roundTo90);
    if (newPrice < basePrice) {
      result.push({ product, basePrice, newPrice });
    }
  }

  return result;
}

export function BulkPromoPanel({
  products,
  categories,
  onProductsUpdated,
  defaultExpanded = true,
}: BulkPromoPanelProps) {
  const [expanded, setExpanded] = useState(defaultExpanded);
  const [discountInput, setDiscountInput] = useState("20");
  const [selectedCategory, setSelectedCategory] = useState("");
  const [maxPriceInput, setMaxPriceInput] = useState("");
  const [roundTo90, setRoundTo90] = useState(true);
  const [isApplying, setIsApplying] = useState(false);
  const [isEnding, setIsEnding] = useState(false);

  const availableCategories = useMemo(
    () =>
      mergeOptionValues(
        categories,
        products.map((p) => p.category),
      ),
    [categories, products],
  );

  const parsedDiscount = Number(discountInput.replace(",", "."));
  const isDiscountValid =
    Number.isFinite(parsedDiscount) && parsedDiscount >= 1 && parsedDiscount <= 90;
  const effectiveDiscount = isDiscountValid ? globalThis.Math.round(parsedDiscount) : 0;

  const trimmedMaxPrice = maxPriceInput.trim().replace(",", ".");
  const parsedMaxPrice = trimmedMaxPrice ? Number(trimmedMaxPrice) : null;
  const maxPriceValue =
    parsedMaxPrice !== null && Number.isFinite(parsedMaxPrice) && parsedMaxPrice > 0
      ? parsedMaxPrice
      : null;

  const eligibleItems = useMemo(
    () =>
      computeEligiblePromoItems(
        products,
        effectiveDiscount,
        selectedCategory,
        maxPriceValue,
        roundTo90,
      ),
    [products, effectiveDiscount, selectedCategory, maxPriceValue, roundTo90],
  );

  const activePromoProducts = useMemo(
    () => products.filter((p) => isProductOnPromo(p)),
    [products],
  );

  const firstExample = eligibleItems[0] ?? null;
  const isBusy = isApplying || isEnding;

  const handleApplyPromo = async () => {
    if (!isDiscountValid || eligibleItems.length === 0 || isBusy) return;

    const categoryNote = selectedCategory ? ` na categoria "${selectedCategory}"` : " em toda a loja";
    const maxNote = maxPriceValue ? ` (peças até ${money(maxPriceValue)})` : "";
    const confirmed = window.confirm(
      `Aplicar ${effectiveDiscount}% de desconto em ${eligibleItems.length} produto(s)${categoryNote}${maxNote}?\n\nOs preços originais serão preservados para você encerrar a promoção em 1 clique quando quiser.`,
    );
    if (!confirmed) return;

    setIsApplying(true);
    try {
      const saleLabel = `${effectiveDiscount}% OFF`;

      if (isSupabaseConfigured && supabase) {
        const chunkSize = 10;
        for (let i = 0; i < eligibleItems.length; i += chunkSize) {
          const chunk = eligibleItems.slice(i, i + chunkSize);
          const responses = await Promise.all(
            chunk.map(({ product, basePrice, newPrice }) =>
              supabase!
                .from("products")
                .update({
                  price: basePrice,
                  sale_price: newPrice,
                  is_on_sale: true,
                  sale_label: saleLabel,
                })
                .eq("id", product.id)
                .eq("store_slug", ACTIVE_STORE_SLUG),
            ),
          );
          const failed = responses.find((res) => res.error);
          if (failed?.error) {
            throw new Error(failed.error.message);
          }
        }
      } else {
        const currentStore = loadStore();
        const updatesById = new Map(eligibleItems.map((item) => [item.product.id, item]));
        const nextProducts = currentStore.products.map((prod) => {
          const matched = updatesById.get(prod.id);
          if (!matched) return prod;
          return {
            ...prod,
            price: matched.basePrice,
            sale_price: matched.newPrice,
            is_on_sale: true,
            sale_label: saleLabel,
          };
        });
        saveStore({ ...currentStore, products: nextProducts });
      }

      await onProductsUpdated();
      toast.success(
        `Promoção de ${effectiveDiscount}% aplicada em ${eligibleItems.length} produto(s)!`,
      );
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Erro ao aplicar promoção em lote.",
      );
    } finally {
      setIsApplying(false);
    }
  };

  const handleEndPromo = async () => {
    if (activePromoProducts.length === 0 || isBusy) return;

    const confirmed = window.confirm(
      `Encerrar a promoção e restaurar os preços originais de ${activePromoProducts.length} produto(s)?`,
    );
    if (!confirmed) return;

    setIsEnding(true);
    try {
      const promoIds = activePromoProducts.map((p) => p.id);

      if (isSupabaseConfigured && supabase) {
        const { error } = await supabase
          .from("products")
          .update({
            is_on_sale: false,
            sale_price: 0,
            sale_label: "",
          })
          .eq("store_slug", ACTIVE_STORE_SLUG)
          .in("id", promoIds);

        if (error) {
          throw new Error(error.message);
        }
      } else {
        const currentStore = loadStore();
        const promoIdSet = new Set(promoIds);
        const nextProducts = currentStore.products.map((prod) => {
          if (!promoIdSet.has(prod.id)) return prod;
          return {
            ...prod,
            price: getProductBasePrice(prod),
            sale_price: 0,
            is_on_sale: false,
            sale_label: "",
          };
        });
        saveStore({ ...currentStore, products: nextProducts });
      }

      await onProductsUpdated();
      toast.success(
        `Preços originais restaurados em ${activePromoProducts.length} produto(s)!`,
      );
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Erro ao encerrar promoção.",
      );
    } finally {
      setIsEnding(false);
    }
  };

  return (
    <section
      aria-label="Promoção em Lote"
      className="mb-5 rounded-xl border bg-muted/30 overflow-hidden"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 border-b bg-muted/40">
        <div className="flex flex-wrap items-center gap-2">
          <Tag size={16} className="text-primary shrink-0" />
          <h3 className="text-sm font-semibold text-foreground">
            🏷️ Promoção em Lote (Desconto por Regra)
          </h3>
          {activePromoProducts.length > 0 && (
            <span className="inline-flex items-center rounded-full bg-primary/10 border border-primary/25 px-2.5 py-0.5 text-[11px] font-medium text-primary">
              {activePromoProducts.length}{" "}
              {activePromoProducts.length === 1
                ? "produto em promoção ativa"
                : "produtos em promoção ativa"}
            </span>
          )}
        </div>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="h-8 gap-1 text-xs text-muted-foreground hover:text-foreground"
          onClick={() => setExpanded((prev) => !prev)}
        >
          {expanded ? (
            <>
              Recolher
              <ChevronUp size={14} />
            </>
          ) : (
            <>
              Expandir
              <ChevronDown size={14} />
            </>
          )}
        </Button>
      </div>

      {expanded && (
        <div className="p-4 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
            {/* Desconto (%) + atalhos rápidos */}
            <div className="space-y-2">
              <label
                htmlFor="bulk-promo-discount"
                className="block text-xs font-medium text-foreground"
              >
                Desconto (%)
              </label>
              <input
                id="bulk-promo-discount"
                type="number"
                min={1}
                max={90}
                step={1}
                value={discountInput}
                disabled={isBusy}
                onChange={(e) => setDiscountInput(e.target.value)}
                className="w-full"
              />
              <div className="flex flex-wrap gap-1.5">
                {DISCOUNT_PRESETS.map((pct) => {
                  const isActive = effectiveDiscount === pct;
                  return (
                    <button
                      key={pct}
                      type="button"
                      disabled={isBusy}
                      onClick={() => setDiscountInput(String(pct))}
                      className={`px-2.5 py-1 rounded-md text-[11px] font-semibold border transition-colors cursor-pointer disabled:opacity-50 ${
                        isActive
                          ? "bg-primary text-primary-foreground border-primary"
                          : "bg-background text-foreground border-border hover:border-primary/60"
                      }`}
                    >
                      {pct}%
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Categoria (opcional) */}
            <div className="space-y-2">
              <label
                htmlFor="bulk-promo-category"
                className="block text-xs font-medium text-foreground"
              >
                Categoria (opcional)
              </label>
              <select
                id="bulk-promo-category"
                value={selectedCategory}
                disabled={isBusy}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className="w-full"
              >
                <option value="">Todas as categorias</option>
                {availableCategories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            {/* Preço máximo do produto (opcional) */}
            <div className="space-y-2">
              <label
                htmlFor="bulk-promo-max-price"
                className="block text-xs font-medium text-foreground"
              >
                Preço máximo do produto (opcional)
              </label>
              <input
                id="bulk-promo-max-price"
                type="number"
                min={0}
                step="0.01"
                placeholder="Ex: 150,00 — vazio = qualquer valor"
                value={maxPriceInput}
                disabled={isBusy}
                onChange={(e) => setMaxPriceInput(e.target.value)}
                className="w-full"
              />
            </div>
          </div>

          {/* Arredondamento psicológico */}
          <label className="inline-flex items-center gap-2 text-xs text-foreground cursor-pointer select-none">
            <input
              type="checkbox"
              checked={roundTo90}
              disabled={isBusy}
              onChange={(e) => setRoundTo90(e.target.checked)}
            />
            <span>Arredondar centavos para ,90 (ex: R$ 79,90)</span>
          </label>

          {/* Prévia inteligente em tempo real */}
          <div className="rounded-lg border bg-background px-3.5 py-2.5 space-y-1 text-xs">
            <p className="text-foreground">
              Esta regra vai atingir{" "}
              <strong className="text-primary">
                {eligibleItems.length} de {products.length} produtos
              </strong>
              {!isDiscountValid && (
                <span className="ml-2 text-destructive">
                  (informe um desconto entre 1% e 90%)
                </span>
              )}
            </p>
            {firstExample ? (
              <p className="text-muted-foreground">
                {`Ex: ${firstExample.product.name} — de `}
                <del>{money(firstExample.basePrice)}</del> por{" "}
                <strong className="text-primary">{money(firstExample.newPrice)}</strong>
              </p>
            ) : (
              <p className="text-muted-foreground">
                Nenhum produto atende aos filtros selecionados.
              </p>
            )}
          </div>

          {/* Botões de ação */}
          <div className="flex flex-wrap items-center gap-2.5">
            <Button
              type="button"
              disabled={!isDiscountValid || eligibleItems.length === 0 || isBusy}
              onClick={() => void handleApplyPromo()}
              className="gap-1.5"
            >
              {isApplying ? <Loader2 size={15} className="animate-spin" /> : <Zap size={15} />}
              {isApplying
                ? "Aplicando desconto..."
                : `⚡ Aplicar Desconto em ${eligibleItems.length} ${
                    eligibleItems.length === 1 ? "Produto" : "Produtos"
                  }`}
            </Button>

            {activePromoProducts.length > 0 && (
              <Button
                type="button"
                variant="outline"
                disabled={isBusy}
                onClick={() => void handleEndPromo()}
                className="gap-1.5 border-destructive/40 text-destructive hover:bg-destructive/10 hover:text-destructive"
              >
                {isEnding ? (
                  <Loader2 size={15} className="animate-spin" />
                ) : (
                  <RotateCcw size={15} />
                )}
                {isEnding
                  ? "Restaurando preços..."
                  : "🔄 Encerrar Promoção (Restaurar Preços)"}
              </Button>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
