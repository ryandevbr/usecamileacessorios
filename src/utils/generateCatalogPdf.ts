import { jsPDF } from "jspdf";
import { STORE_CONFIG } from "@/config/store.config";
import { money, priceOf } from "@/data/admin-defaults";
import type { Product } from "@/types";
import { optionLookupKey } from "@/services/catalogOptionsService";
import { cleanDisplayStoreUrl } from "@/utils/generateStoryCard";
import { isProductSoldOut } from "@/utils/productStatus";

export interface CatalogPdfParams {
  products: Product[];
  storeName: string;
  storeUrl: string;
  logoUrl?: string;
  includeSoldOut?: boolean;
  showPrices?: boolean;
  selectedCategory?: string;
}

export interface CatalogPdfResult {
  blob: Blob;
  filename: string;
  productCount: number;
}

export interface LoadedJpegImage {
  dataUrl: string;
  width: number;
  height: number;
}

type RgbTuple = [number, number, number];

const FALLBACK_PRIMARY_RGB: RgbTuple = [24, 24, 27];

export function parseColorToRgb(rawColor: string | null | undefined): RgbTuple | null {
  const value = String(rawColor ?? "").trim();
  if (!value) return null;

  const hexMatch = value.match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i);
  if (hexMatch) {
    const hex = hexMatch[1] ?? "";
    if (hex.length === 3) {
      return [
        parseInt((hex[0] ?? "0") + (hex[0] ?? "0"), 16),
        parseInt((hex[1] ?? "0") + (hex[1] ?? "0"), 16),
        parseInt((hex[2] ?? "0") + (hex[2] ?? "0"), 16),
      ];
    }
    return [
      parseInt(hex.slice(0, 2), 16),
      parseInt(hex.slice(2, 4), 16),
      parseInt(hex.slice(4, 6), 16),
    ];
  }

  const rgbMatch = value.match(/^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/i);
  if (rgbMatch) {
    return [
      Math.min(255, Math.max(0, Number(rgbMatch[1]))),
      Math.min(255, Math.max(0, Number(rgbMatch[2]))),
      Math.min(255, Math.max(0, Number(rgbMatch[3]))),
    ];
  }

  // Converte formatos CSS modernos (ex: oklch) usando um canvas 1x1 quando disponível
  if (typeof document !== "undefined") {
    try {
      const c = document.createElement("canvas");
      c.width = 1;
      c.height = 1;
      const ctx = c.getContext("2d");
      if (ctx) {
        ctx.fillStyle = "#18181b";
        ctx.fillStyle = value;
        ctx.fillRect(0, 0, 1, 1);
        const px = ctx.getImageData(0, 0, 1, 1).data;
        if (px.length >= 3) {
          return [px[0] ?? 24, px[1] ?? 24, px[2] ?? 27];
        }
      }
    } catch {
      // ignora fallback de canvas em ambientes de teste
    }
  }

  return null;
}

function readPrimaryBrandRgb(): RgbTuple {
  if (typeof document !== "undefined" && typeof getComputedStyle === "function") {
    const cssPrimary = getComputedStyle(document.documentElement)
      .getPropertyValue("--primary")
      .trim();
    const parsed = parseColorToRgb(cssPrimary);
    if (parsed) return parsed;
  }

  const configPrimary = parseColorToRgb(STORE_CONFIG.theme?.primary);
  if (configPrimary) return configPrimary;

  return FALLBACK_PRIMARY_RGB;
}

function slugifyCatalogName(name: string): string {
  const clean = String(name || STORE_CONFIG.slug || "loja")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);
  return clean || "loja";
}

function loadHtmlImage(src: string, crossOriginAnonymous: boolean): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    if (crossOriginAnonymous) {
      img.crossOrigin = "anonymous";
    }
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

export async function loadImageAsJpegDataUrl(
  url: string,
  maxDim = 600,
): Promise<LoadedJpegImage | null> {
  const cleanUrl = String(url || "").trim();
  if (!cleanUrl || typeof document === "undefined") return null;

  let objectUrl = "";
  let img: HTMLImageElement | null = null;

  try {
    if (
      typeof fetch === "function" &&
      typeof URL !== "undefined" &&
      typeof URL.createObjectURL === "function"
    ) {
      try {
        const res = await fetch(cleanUrl, { mode: "cors" });
        if (res.ok) {
          const blob = await res.blob();
          if (blob.size > 0) {
            objectUrl = URL.createObjectURL(blob);
            img = await loadHtmlImage(objectUrl, false);
          }
        }
      } catch {
        // segue para fallback direto com crossOrigin="anonymous"
      }
    }

    if (!img) {
      img = await loadHtmlImage(cleanUrl, true);
    }
    if (!img) return null;

    const srcW = img.naturalWidth || img.width || 1;
    const srcH = img.naturalHeight || img.height || 1;
    const scale = Math.min(1, maxDim / Math.max(srcW, srcH));
    const targetW = Math.max(1, globalThis.Math.round(srcW * scale));
    const targetH = Math.max(1, globalThis.Math.round(srcH * scale));

    const canvas = document.createElement("canvas");
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;

    // Preserva transparência de logos/PNGs sobre fundo branco limpo
    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(0, 0, targetW, targetH);
    ctx.drawImage(img, 0, 0, targetW, targetH);

    const dataUrl = canvas.toDataURL("image/jpeg", 0.82);
    return { dataUrl, width: targetW, height: targetH };
  } catch {
    return null;
  } finally {
    if (objectUrl && typeof URL !== "undefined" && typeof URL.revokeObjectURL === "function") {
      URL.revokeObjectURL(objectUrl);
    }
  }
}

export function filterCatalogProducts(
  products: Product[],
  selectedCategory = "all",
  includeSoldOut = false,
): Product[] {
  const normalizedCategory =
    selectedCategory && selectedCategory !== "all" ? optionLookupKey(selectedCategory) : "";

  return products.filter((product) => {
    if (!includeSoldOut && isProductSoldOut(product)) {
      return false;
    }
    if (normalizedCategory && optionLookupKey(product.category) !== normalizedCategory) {
      return false;
    }
    return true;
  });
}

function getPromoDisplayPrices(product: Product): {
  currentPrice: number;
  originalPrice: number | null;
} {
  const legacyOriginal = (product as Product & { original_price?: number | null }).original_price;
  if (
    typeof legacyOriginal === "number" &&
    Number.isFinite(legacyOriginal) &&
    legacyOriginal > Number(product.price)
  ) {
    return { currentPrice: Number(product.price), originalPrice: legacyOriginal };
  }

  if (
    product.is_on_sale &&
    Number(product.sale_price) > 0 &&
    Number(product.sale_price) < Number(product.price)
  ) {
    return { currentPrice: Number(product.sale_price), originalPrice: Number(product.price) };
  }

  return { currentPrice: priceOf(product), originalPrice: null };
}

function clampLinesWithEllipsis(
  pdf: jsPDF,
  text: string,
  maxWidth: number,
  maxLines: number,
): string[] {
  const lines = pdf.splitTextToSize(String(text || "").trim(), maxWidth) as string[];
  if (lines.length <= maxLines) return lines;

  const kept = lines.slice(0, maxLines);
  let lastLine = (kept[maxLines - 1] ?? "").trimEnd();
  while (lastLine.length > 1 && pdf.getTextWidth(`${lastLine}...`) > maxWidth) {
    lastLine = lastLine.slice(0, -1).trimEnd();
  }
  kept[maxLines - 1] = `${lastLine}...`;
  return kept;
}

export async function generateCatalogPdf(params: CatalogPdfParams): Promise<CatalogPdfResult> {
  const {
    products,
    storeName,
    storeUrl,
    logoUrl = "/logo.png",
    includeSoldOut = false,
    showPrices = true,
    selectedCategory = "all",
  } = params;

  const filtered = filterCatalogProducts(products, selectedCategory, includeSoldOut);
  if (filtered.length === 0) {
    throw new Error("Nenhum produto encontrado para os filtros selecionados.");
  }

  const primaryRgb = readPrimaryBrandRgb();
  const cleanUrl = cleanDisplayStoreUrl(storeUrl);
  const fullStoreUrl = /^https?:\/\//i.test(storeUrl.trim())
    ? storeUrl.trim().replace(/\/+$/, "")
    : `https://${cleanUrl}`;

  // Pré-carrega logo e imagens dos produtos em lotes paralelos (leve em JPEG)
  const logoImage = await loadImageAsJpegDataUrl(logoUrl, 400);
  const productImages: Array<LoadedJpegImage | null> = new Array(filtered.length).fill(null);
  const batchSize = 6;
  for (let i = 0; i < filtered.length; i += batchSize) {
    const slice = filtered.slice(i, i + batchSize);
    const loaded = await Promise.all(
      slice.map((item) => loadImageAsJpegDataUrl(item.image_url, 600)),
    );
    loaded.forEach((img, offset) => {
      productImages[i + offset] = img;
    });
  }

  const pdf = new jsPDF({
    orientation: "portrait",
    unit: "mm",
    format: "a4",
  });

  const pageWidth = 210;
  const marginX = 14;
  const colGap = 6;
  const cardW = (pageWidth - marginX * 2 - colGap) / 2; // 88mm
  const cardH = 74;
  const rowGap = 6;
  const itemsPerPage = 6;

  // =========================================================================
  // CABEÇALHO DA PÁGINA 1 (y = 0 a 42mm)
  // =========================================================================
  pdf.setFillColor(primaryRgb[0], primaryRgb[1], primaryRgb[2]);
  pdf.rect(0, 0, pageWidth, 42, "F");

  let headerTextX = marginX;
  if (logoImage) {
    const boxSize = 26;
    const boxX = marginX;
    const boxY = 8;
    pdf.setFillColor(255, 255, 255);
    pdf.roundedRect(boxX, boxY, boxSize, boxSize, 3, 3, "F");

    const pad = 2;
    const maxW = boxSize - pad * 2;
    const maxH = boxSize - pad * 2;
    const scale = Math.min(maxW / logoImage.width, maxH / logoImage.height);
    const drawW = logoImage.width * scale;
    const drawH = logoImage.height * scale;
    const drawX = boxX + (boxSize - drawW) / 2;
    const drawY = boxY + (boxSize - drawH) / 2;
    pdf.addImage(logoImage.dataUrl, "JPEG", drawX, drawY, drawW, drawH);
    headerTextX = boxX + boxSize + 6;
  }

  pdf.setTextColor(255, 255, 255);
  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(18);
  const storeTitleLines = clampLinesWithEllipsis(
    pdf,
    storeName || STORE_CONFIG.name,
    pageWidth - headerTextX - marginX,
    1,
  );
  pdf.text(storeTitleLines[0] ?? storeName, headerTextX, 17);

  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(10.5);
  const subtitle =
    selectedCategory && selectedCategory !== "all"
      ? `Catálogo Oficial de Produtos · ${selectedCategory}`
      : "Catálogo Oficial de Produtos";
  pdf.text(subtitle, headerTextX, 24.5);

  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(9.5);
  pdf.textWithLink(cleanUrl, headerTextX, 33, { url: fullStoreUrl });

  // =========================================================================
  // GRADE EDITORIAL DE CARDS (2 colunas × 3 linhas = 6 produtos por página)
  // =========================================================================
  filtered.forEach((product, idx) => {
    const pageIndex = Math.floor(idx / itemsPerPage);
    const indexOnPage = idx % itemsPerPage;

    if (idx > 0 && indexOnPage === 0) {
      pdf.addPage();
    }

    const col = indexOnPage % 2;
    const row = Math.floor(indexOnPage / 2);
    const startY = pageIndex === 0 ? 48 : 18;
    const x = marginX + col * (cardW + colGap);
    const y = startY + row * (cardH + rowGap);

    // Card branco com borda cinza clara (#E5E7EB)
    pdf.setFillColor(255, 255, 255);
    pdf.setDrawColor(229, 231, 235);
    pdf.setLineWidth(0.35);
    pdf.roundedRect(x, y, cardW, cardH, 2.5, 2.5, "FD");

    // Área da foto no topo do card
    const photoX = x + 3;
    const photoY = y + 3;
    const photoW = cardW - 6;
    const photoH = 44;

    pdf.setFillColor(249, 250, 251);
    pdf.roundedRect(photoX, photoY, photoW, photoH, 1.8, 1.8, "F");

    const loadedImg = productImages[idx] ?? null;
    if (loadedImg) {
      const scale = Math.min((photoW - 2) / loadedImg.width, (photoH - 2) / loadedImg.height);
      const drawW = loadedImg.width * scale;
      const drawH = loadedImg.height * scale;
      const drawX = photoX + (photoW - drawW) / 2;
      const drawY = photoY + (photoH - drawH) / 2;
      pdf.addImage(loadedImg.dataUrl, "JPEG", drawX, drawY, drawW, drawH);
    } else {
      pdf.setTextColor(156, 163, 175);
      pdf.setFont("helvetica", "normal");
      pdf.setFontSize(8);
      pdf.text("Sem imagem", photoX + photoW / 2, photoY + photoH / 2 + 1, { align: "center" });
    }

    // Selo ESGOTADO no card do PDF caso includeSoldOut esteja ativo
    const soldOut = isProductSoldOut(product);
    if (includeSoldOut && soldOut) {
      const badgeW = 22;
      const badgeH = 5.5;
      const badgeX = photoX + photoW - badgeW - 2;
      const badgeY = photoY + 2;
      pdf.setFillColor(24, 24, 27);
      pdf.roundedRect(badgeX, badgeY, badgeW, badgeH, 1.2, 1.2, "F");
      pdf.setTextColor(255, 255, 255);
      pdf.setFont("helvetica", "bold");
      pdf.setFontSize(6.5);
      pdf.text("ESGOTADO", badgeX + badgeW / 2, badgeY + 3.8, { align: "center" });
    }

    // Categoria em letras pequenas
    const contentX = x + 4;
    const contentMaxW = cardW - 8;
    const catLabel = String(product.category || "").trim().toUpperCase();
    pdf.setTextColor(107, 114, 128);
    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(7);
    if (catLabel) {
      pdf.text(catLabel.slice(0, 34), contentX, y + 51.5);
    }

    // Nome do produto (até 2 linhas com reticências)
    pdf.setTextColor(24, 24, 27);
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(9.5);
    const nameLines = clampLinesWithEllipsis(pdf, product.name, contentMaxW, 2);
    pdf.text(nameLines, contentX, y + 56.2, { lineHeightFactor: 1.22 });

    // Preço (opcional)
    if (showPrices) {
      const { currentPrice, originalPrice } = getPromoDisplayPrices(product);
      const priceY = y + 69.5;
      let cursorX = contentX;

      if (originalPrice !== null && originalPrice > currentPrice) {
        const oldStr = money(originalPrice);
        pdf.setTextColor(156, 163, 175);
        pdf.setFont("helvetica", "normal");
        pdf.setFontSize(8);
        pdf.text(oldStr, cursorX, priceY);
        const oldW = pdf.getTextWidth(oldStr);
        pdf.setDrawColor(156, 163, 175);
        pdf.setLineWidth(0.25);
        pdf.line(cursorX, priceY - 1, cursorX + oldW, priceY - 1);
        cursorX += oldW + 3;
      }

      pdf.setTextColor(primaryRgb[0], primaryRgb[1], primaryRgb[2]);
      pdf.setFont("helvetica", "bold");
      pdf.setFontSize(11);
      pdf.text(money(currentPrice), cursorX, priceY);
    }
  });

  // =========================================================================
  // RODAPÉ EM TODAS AS PÁGINAS (y = 288mm)
  // =========================================================================
  const totalPages = pdf.getNumberOfPages();
  for (let page = 1; page <= totalPages; page++) {
    pdf.setPage(page);
    pdf.setDrawColor(229, 231, 235);
    pdf.setLineWidth(0.25);
    pdf.line(marginX, 283, pageWidth - marginX, 283);

    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(8.5);
    pdf.setTextColor(107, 114, 128);
    const prefix = "Peça online: ";
    pdf.text(prefix, marginX, 288);
    const prefixW = pdf.getTextWidth(prefix);

    pdf.setFont("helvetica", "bold");
    pdf.setTextColor(primaryRgb[0], primaryRgb[1], primaryRgb[2]);
    pdf.textWithLink(cleanUrl, marginX + prefixW, 288, { url: fullStoreUrl });

    pdf.setFont("helvetica", "normal");
    pdf.setTextColor(107, 114, 128);
    pdf.text(`Página ${page} de ${totalPages}`, pageWidth - marginX, 288, { align: "right" });
  }

  const blob = pdf.output("blob");
  const slug = slugifyCatalogName(STORE_CONFIG.slug || storeName);
  return {
    blob,
    filename: `catalogo-${slug}.pdf`,
    productCount: filtered.length,
  };
}
