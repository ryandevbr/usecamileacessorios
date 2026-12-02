import { useMemo, useState } from "react";
import { Download, FileText, Loader2, Share2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import type { Product } from "@/types";
import { mergeOptionValues } from "@/services/catalogOptionsService";
import { filterCatalogProducts, generateCatalogPdf } from "@/utils/generateCatalogPdf";

export interface CatalogPdfModalProps {
  open: boolean;
  products: Product[];
  categories: string[];
  storeName: string;
  storeUrl: string;
  logoUrl?: string;
  onClose: () => void;
}

export function CatalogPdfModal({
  open,
  products,
  categories,
  storeName,
  storeUrl,
  logoUrl = "/logo.png",
  onClose,
}: CatalogPdfModalProps) {
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [showPrices, setShowPrices] = useState(true);
  const [includeSoldOut, setIncludeSoldOut] = useState(false);
  const [generatingMode, setGeneratingMode] = useState<"download" | "share" | null>(null);

  const availableCategories = useMemo(
    () =>
      mergeOptionValues(
        categories,
        products.map((p) => p.category),
      ),
    [categories, products],
  );

  const filteredProducts = useMemo(
    () => filterCatalogProducts(products, selectedCategory, includeSoldOut),
    [products, selectedCategory, includeSoldOut],
  );

  const isBusy = generatingMode !== null;

  const triggerDownload = (blob: Blob, filename: string) => {
    const link = document.createElement("a");
    const objectUrl = URL.createObjectURL(blob);
    link.href = objectUrl;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(objectUrl), 1500);
  };

  const handleExport = async (mode: "download" | "share") => {
    if (filteredProducts.length === 0 || isBusy) return;
    setGeneratingMode(mode);

    try {
      const result = await generateCatalogPdf({
        products,
        storeName,
        storeUrl,
        logoUrl,
        includeSoldOut,
        showPrices,
        selectedCategory,
      });

      if (mode === "share") {
        const file = new File([result.blob], result.filename, { type: "application/pdf" });
        if (
          typeof navigator !== "undefined" &&
          typeof navigator.share === "function" &&
          navigator.canShare?.({ files: [file] })
        ) {
          try {
            await navigator.share({
              files: [file],
              title: `Catálogo ${storeName}`,
            });
            toast.success("Compartilhamento do catálogo PDF aberto!");
            return;
          } catch (shareErr) {
            if (shareErr instanceof Error && shareErr.name === "AbortError") {
              return;
            }
          }
        }

        triggerDownload(result.blob, result.filename);
        toast.info(
          "Compartilhamento direto indisponível neste navegador — o PDF foi baixado para envio no WhatsApp.",
        );
        return;
      }

      triggerDownload(result.blob, result.filename);
      toast.success(`Catálogo PDF gerado com ${result.productCount} produto(s)!`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erro ao gerar catálogo em PDF.");
    } finally {
      setGeneratingMode(null);
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen && !isBusy) onClose();
      }}
    >
      <DialogContent className="admin-scope max-h-[90dvh] overflow-y-auto w-[calc(100%-24px)] max-w-md space-y-4">
        <div>
          <DialogTitle className="font-display text-2xl flex items-center gap-2">
            <FileText size={20} className="text-primary shrink-0" />
            Gerar Catálogo em PDF (A4)
          </DialogTitle>
          <DialogDescription>
            Monte um catálogo editorial leve e pronto para enviar no WhatsApp das suas clientes.
          </DialogDescription>
        </div>

        <div className="space-y-3.5">
          <div className="space-y-1.5">
            <label
              htmlFor="catalog-pdf-category"
              className="block text-xs font-medium text-foreground"
            >
              Categoria
            </label>
            <select
              id="catalog-pdf-category"
              value={selectedCategory}
              disabled={isBusy}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="w-full"
            >
              <option value="all">Todas as categorias</option>
              {availableCategories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-2.5 rounded-lg border bg-muted/35 p-3.5">
            <label className="flex items-center gap-2.5 text-xs text-foreground cursor-pointer select-none">
              <input
                type="checkbox"
                checked={showPrices}
                disabled={isBusy}
                onChange={(e) => setShowPrices(e.target.checked)}
              />
              <span>Mostrar preços no catálogo</span>
            </label>
            <label className="flex items-center gap-2.5 text-xs text-foreground cursor-pointer select-none">
              <input
                type="checkbox"
                checked={includeSoldOut}
                disabled={isBusy}
                onChange={(e) => setIncludeSoldOut(e.target.checked)}
              />
              <span>Incluir produtos esgotados</span>
            </label>
          </div>

          <div className="rounded-lg border bg-background px-3.5 py-2.5 text-xs text-foreground">
            <strong className="text-primary">{filteredProducts.length}</strong>{" "}
            {filteredProducts.length === 1
              ? "produto será incluído no PDF"
              : "produtos serão incluídos no PDF"}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-2.5 pt-1">
          <Button
            type="button"
            className="w-full h-11 font-semibold"
            disabled={filteredProducts.length === 0 || isBusy}
            onClick={() => void handleExport("share")}
          >
            {isBusy ? <Loader2 size={16} className="animate-spin" /> : <Share2 size={16} />}
            {isBusy ? "⏳ Gerando PDF..." : "📤 Compartilhar PDF (WhatsApp)"}
          </Button>
          <Button
            type="button"
            variant="outline"
            className="w-full h-10 text-xs font-medium"
            disabled={filteredProducts.length === 0 || isBusy}
            onClick={() => void handleExport("download")}
          >
            {isBusy ? <Loader2 size={15} className="animate-spin" /> : <Download size={15} />}
            {isBusy ? "⏳ Gerando PDF..." : "⬇️ Baixar Arquivo PDF"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
