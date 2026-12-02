/**
 * Utilitários de contraste para cores de marca (hex).
 * Mantidos fora de store.config.ts para não depender da regeneração desse arquivo por loja.
 */

type Rgb = { r: number; g: number; b: number };

export function parseHexColor(hex: string | null | undefined): Rgb | null {
  let clean = String(hex ?? "").trim().replace(/^#/, "");
  if (/^[0-9a-f]{3}$/i.test(clean)) {
    clean = clean
      .split("")
      .map((c) => c + c)
      .join("");
  }
  if (!/^[0-9a-f]{6}$/i.test(clean)) return null;
  return {
    r: parseInt(clean.slice(0, 2), 16),
    g: parseInt(clean.slice(2, 4), 16),
    b: parseInt(clean.slice(4, 6), 16),
  };
}

/** Luminância relativa WCAG 2.x (0 = preto, 1 = branco). */
export function relativeLuminance(hex: string | null | undefined): number {
  const rgb = parseHexColor(hex);
  if (!rgb) return 0;
  const channel = (v: number) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel(rgb.r) + 0.7152 * channel(rgb.g) + 0.0722 * channel(rgb.b);
}

/** Razão de contraste WCAG entre duas cores (1 a 21). */
export function contrastRatio(a: string | null | undefined, b: string | null | undefined): number {
  const la = relativeLuminance(a);
  const lb = relativeLuminance(b);
  const [hi, lo] = la >= lb ? [la, lb] : [lb, la];
  return (hi + 0.05) / (lo + 0.05);
}

export const DARK_TEXT = "#111827";
export const LIGHT_TEXT = "#FFFFFF";

/**
 * true quando a cor é clara o bastante para exigir texto escuro.
 * Escolhe o texto (branco ou #111827) que oferecer maior contraste com o fundo.
 * Cores inválidas são tratadas como escuras (texto branco).
 */
export function isLightColor(hex: string | null | undefined): boolean {
  if (!parseHexColor(hex)) return false;
  return contrastRatio(hex, DARK_TEXT) > contrastRatio(hex, LIGHT_TEXT);
}

/** Cor de texto/ícone legível sobre o fundo informado. */
export function readableTextOn(hex: string | null | undefined): string {
  return isLightColor(hex) ? DARK_TEXT : LIGHT_TEXT;
}
