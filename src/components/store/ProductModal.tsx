import { MessageCircle, Share2 } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { getWhatsappUrl } from "@/config/store.config";
import type { Product } from "@/data/catalog";
import { useStore } from "@/lib/store-context";
import { PriceTag, SizeChips } from "./ProductCard";

function formatCharacteristic(item: unknown): string {
  if (typeof item === "string") return item.trim();
  if (item && typeof item === "object") {
    const rec = item as { attribute?: unknown; label?: unknown; value?: unknown };
    const attr =
      typeof rec.attribute === "string"
        ? rec.attribute.trim()
        : typeof rec.label === "string"
          ? rec.label.trim()
          : "";
    const val = typeof rec.value === "string" ? rec.value.trim() : "";
    if (attr && val) return `${attr}: ${val}`;
    return val || attr;
  }
  return "";
}

export function ProductModal({ p, onClose }: { p: Product | null; onClose: () => void }) {
  const { add, setCartOpen } = useStore();
  const [size, setSize] = useState<string | null>(null);

  useEffect(() => {
    const nextSizes = Array.isArray(p?.sizes)
      ? p.sizes.filter((s): s is string => typeof s === "string" && s.trim() !== "")
      : [];
    setSize(nextSizes.length === 1 ? (nextSizes[0] ?? null) : null);
  }, [p]);

  if (!p) return null;

  const safeSizes = Array.isArray(p.sizes)
    ? p.sizes.filter((s): s is string => typeof s === "string" && s.trim() !== "")
    : [];
  const safeCharacteristics = (Array.isArray(p.characteristics) ? p.characteristics : [])
    .map(formatCharacteristic)
    .filter(Boolean);
  const coverImage = p.image_url || (Array.isArray(p.images) ? p.images[0] : "") || "";

  const skuLabel = p.sku ? ` (SKU ${p.sku})` : "";
  const wa = getWhatsappUrl(`Olá! Tenho uma dúvida sobre a peça "${p.name}"${skuLabel}.`);

  const share = async () => {
    await navigator.clipboard.writeText(`${window.location.origin}/?produto=${p.id}`);
    toast.success("Link da peça copiado!");
  };

  const handleAdd = () => {
    if (safeSizes.length > 0 && !size) {
      toast.error("Escolha um tamanho");
      return;
    }
    const selectedSize = safeSizes.length > 0 ? (size ?? "") : "";
    add(p.id, selectedSize);
    onClose();
    setCartOpen(true);
  };

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[92vh] max-w-4xl overflow-y-auto p-0 sm:rounded-xl">
        <div className="grid md:grid-cols-2">
          {coverImage ? (
            <img
              src={coverImage}
              alt={p.name}
              className="aspect-[3/4] w-full object-cover md:rounded-l-xl"
            />
          ) : (
            <div className="grid aspect-[3/4] w-full place-items-center bg-surface text-sm text-muted-foreground md:rounded-l-xl">
              Sem imagem
            </div>
          )}
          <div className="flex flex-col gap-4 p-6 md:p-8">
            <p className="text-[11px] uppercase tracking-[0.25em] text-muted-foreground">
              {p.category || "Geral"}
              {p.material ? ` • ${p.material}` : ""}
            </p>
            <DialogTitle className="font-display text-3xl font-medium leading-tight">
              {p.name}
            </DialogTitle>
            <PriceTag p={p} large />
            {p.description && (
              <DialogDescription className="text-sm leading-relaxed text-muted-foreground">
                {p.description}
              </DialogDescription>
            )}
            {safeCharacteristics.length > 0 && (
              <div>
                <h4 className="mb-2 text-xs font-semibold uppercase tracking-widest">
                  Detalhes & Características
                </h4>
                <ul className="space-y-1 text-sm text-muted-foreground">
                  {safeCharacteristics.map((c, idx) => (
                    <li key={`${c}-${idx}`}>— {c}</li>
                  ))}
                </ul>
              </div>
            )}
            {safeSizes.length > 0 && (
              <div>
                <h4 className="mb-2 text-xs font-semibold uppercase tracking-widest">
                  Tamanho / Numeração
                </h4>
                <SizeChips sizes={safeSizes} value={size} onChange={setSize} />
              </div>
            )}
            <div className="mt-2 flex flex-col gap-2">
              {p.in_stock ? (
                <button
                  onClick={handleAdd}
                  className="rounded-md bg-primary py-3 text-sm font-semibold uppercase tracking-widest text-primary-foreground transition hover:bg-primary-hover"
                >
                  Adicionar à sacola
                </button>
              ) : (
                <span className="rounded-md border border-border py-3 text-center text-sm font-semibold uppercase tracking-widest text-muted-foreground">
                  Esgotado
                </span>
              )}
              <a
                href={wa}
                target="_blank"
                rel="noreferrer"
                className="flex items-center justify-center gap-2 rounded-md border border-foreground py-3 text-sm font-medium transition hover:bg-surface"
              >
                <MessageCircle className="size-4" /> Tirar dúvida no WhatsApp
              </a>
              <button
                onClick={share}
                className="flex items-center justify-center gap-2 py-2 text-sm text-muted-foreground hover:text-foreground"
              >
                <Share2 className="size-4" /> Compartilhar peça
              </button>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
