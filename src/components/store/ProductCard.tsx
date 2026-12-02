import { Heart } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import type { Product } from "@/data/catalog";
import { brl, unitPrice } from "@/lib/cart-math";
import { useStore } from "@/lib/store-context";

export function PriceTag({ p, large }: { p: Product; large?: boolean }) {
  const cls = large ? "text-2xl" : "text-base";
  if (p.listing_type === "rental" && p.rental_price != null) {
    return (
      <p className={`${cls} font-semibold text-foreground`}>
        {brl(p.rental_price)}{" "}
        {p.rental_period && (
          <span className="text-xs font-normal text-muted-foreground">{p.rental_period}</span>
        )}
      </p>
    );
  }
  return (
    <div className="space-y-0.5">
      <p className="flex items-baseline gap-2">
        <span className={`${cls} font-semibold ${p.is_on_sale ? "text-primary" : "text-foreground"}`}>
          {brl(unitPrice(p))}
        </span>
        {p.is_on_sale && (
          <span className="text-sm text-muted-foreground line-through">{brl(p.price)}</span>
        )}
      </p>
      {p.listing_type === "both" && p.rental_price != null && p.rental_price > 0 && (
        <p className="text-xs text-muted-foreground">
          Aluguel: <strong className="text-foreground">{brl(p.rental_price)}</strong>
          {p.rental_period ? ` ${p.rental_period}` : ""}
        </p>
      )}
    </div>
  );
}

export function SizeChips({
  sizes,
  value,
  onChange,
}: {
  sizes?: string[] | null | undefined;
  value: string | null;
  onChange: (s: string) => void;
}) {
  const safeSizes = Array.isArray(sizes)
    ? sizes.filter((s): s is string => typeof s === "string" && s.trim() !== "")
    : [];
  if (safeSizes.length === 0) return null;

  return (
    <div className="flex min-h-7 flex-wrap gap-1">
      {safeSizes.map((s) => (
        <button
          key={s}
          type="button"
          onClick={() => onChange(s)}
          aria-pressed={value === s}
          className={`min-w-7 rounded-md border px-1 py-1 text-[11px] sm:min-w-8 sm:px-1.5 sm:text-xs font-medium transition ${
            value === s
              ? "border-foreground bg-foreground text-background"
              : "border-border text-foreground hover:border-foreground"
          }`}
        >
          {s}
        </button>
      ))}
    </div>
  );
}

export function ProductCard({ p, onOpen }: { p: Product; onOpen: () => void }) {
  const { add, favorites, toggleFav } = useStore();
  const safeSizes = Array.isArray(p?.sizes)
    ? p.sizes.filter((s): s is string => typeof s === "string" && s.trim() !== "")
    : [];
  const safeFavorites = Array.isArray(favorites) ? favorites : [];
  const [size, setSize] = useState<string | null>(
    safeSizes.length === 1 ? (safeSizes[0] ?? null) : null,
  );
  const fav = safeFavorites.includes(p.id);
  const coverImage = p.image_url || (Array.isArray(p.images) ? p.images[0] : "") || "";

  const handleAdd = () => {
    if (safeSizes.length > 0 && !size) {
      toast.error("Escolha um tamanho primeiro");
      return;
    }
    const selectedSize = safeSizes.length > 0 ? (size ?? "") : "";
    add(p.id, selectedSize);
    toast.success(
      selectedSize ? `${p.name} (${selectedSize}) na sacola` : `${p.name} na sacola`,
    );
  };

  return (
    <article className="group flex flex-col" data-testid="product-card">
      <div className="relative overflow-hidden rounded-lg bg-surface">
        <button onClick={onOpen} className="block w-full" aria-label={`Ver ${p.name}`}>
          {coverImage ? (
            <img
              src={coverImage}
              alt={p.name}
              loading="lazy"
              className={`aspect-[3/4] w-full object-cover transition duration-700 group-hover:scale-105 ${
                p.in_stock ? "" : "opacity-60 grayscale"
              }`}
            />
          ) : (
            <div className="grid aspect-[3/4] w-full place-items-center bg-surface text-xs text-muted-foreground">
              Sem imagem
            </div>
          )}
        </button>
        <div className="absolute left-3 top-3 flex flex-col items-start gap-1">
          {p.is_on_sale && (
            <span className="rounded-sm bg-primary px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-primary-foreground">
              {p.sale_label || "Promoção"}
            </span>
          )}
          {(p.listing_type === "rental" || p.listing_type === "both") && (
            <span className="rounded-sm bg-foreground px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-background">
              {p.listing_type === "both" ? "Venda / Aluguel" : "Aluguel"}
            </span>
          )}
          {p.material && (
            <span className="rounded-sm bg-background/90 px-2 py-0.5 text-[10px] font-medium uppercase tracking-wider text-foreground">
              {p.material}
            </span>
          )}
        </div>
        <button
          onClick={() => toggleFav(p.id)}
          aria-label={fav ? "Remover dos favoritos" : "Favoritar"}
          className="absolute right-3 top-3 grid size-9 place-items-center rounded-full bg-background/90 text-foreground transition hover:scale-110"
        >
          <Heart className={`size-4 ${fav ? "fill-primary text-primary" : ""}`} />
        </button>
      </div>
      <div className="mt-3 flex flex-1 flex-col gap-2">
        <button
          onClick={onOpen}
          className="line-clamp-2 min-h-10 text-left text-sm font-medium text-foreground hover:text-primary"
        >
          {p.name}
        </button>
        <PriceTag p={p} />
        <SizeChips sizes={safeSizes} value={size} onChange={setSize} />
        <div className="mt-auto pt-1">
          {p.in_stock ? (
            <button
              onClick={handleAdd}
              className="w-full whitespace-nowrap rounded-md bg-foreground px-1 py-2.5 text-[10px] font-semibold uppercase tracking-wider sm:text-xs sm:tracking-widest text-background transition hover:bg-primary hover:text-primary-foreground"
            >
              Adicionar à sacola
            </button>
          ) : (
            <span className="block w-full whitespace-nowrap rounded-md border border-border py-2.5 text-center text-[10px] font-semibold uppercase tracking-wider sm:text-xs sm:tracking-widest text-muted-foreground">
              Esgotado
            </span>
          )}
        </div>
      </div>
    </article>
  );
}
