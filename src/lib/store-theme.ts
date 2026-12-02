import { STORE_CONFIG, type StoreThemeConfig } from "@/config/store.config";

type Rgb = { r: number; g: number; b: number };

const DEFAULT_THEME: StoreThemeConfig = {
  primary: "#9A5B36",
  primaryHover: "#7F4A2B",
  secondary: "#F5F5F4",
  background: "#FFFFFF",
  surface: "#F5F5F4",
  foreground: "#1C1917",
  mutedForeground: "#78716C",
};

export const DARK_FOREGROUND = "#1C1917";
export const LIGHT_FOREGROUND = "#FFFFFF";

const CSS_COLOR_FN_RE = /^(rgb|rgba|hsl|hsla|oklch|oklab|lab|lch|color-mix)\([^;{}]+\)$/i;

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

export function normalizeThemeColor(value: string | null | undefined, fallback: string): string {
  const raw = String(value ?? "").trim();
  if (!raw) return fallback;

  const rgb = parseHexColor(raw);
  if (rgb) {
    const toHex = (n: number) => n.toString(16).padStart(2, "0").toUpperCase();
    return `#${toHex(rgb.r)}${toHex(rgb.g)}${toHex(rgb.b)}`;
  }

  if (CSS_COLOR_FN_RE.test(raw)) {
    return raw;
  }

  return fallback;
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

/** Razão de contraste WCAG entre duas cores hex (1 a 21). */
export function contrastRatio(a: string | null | undefined, b: string | null | undefined): number {
  const la = relativeLuminance(a);
  const lb = relativeLuminance(b);
  const [hi, lo] = la >= lb ? [la, lb] : [lb, la];
  return (hi + 0.05) / (lo + 0.05);
}

/** true quando a cor hex é clara o bastante para exigir texto escuro. */
export function isLightColor(hex: string | null | undefined): boolean {
  if (!parseHexColor(hex)) return false;
  return contrastRatio(hex, DARK_FOREGROUND) > contrastRatio(hex, LIGHT_FOREGROUND);
}

/** Escolhe texto claro ou escuro com maior contraste WCAG sobre `bgHex`. */
export function readableTextOn(
  bgHex: string | null | undefined,
  darkCandidate: string = DARK_FOREGROUND,
  lightCandidate: string = LIGHT_FOREGROUND,
): string {
  if (!parseHexColor(bgHex)) return lightCandidate;
  const safeDark =
    parseHexColor(darkCandidate) && relativeLuminance(darkCandidate) < 0.25
      ? darkCandidate
      : DARK_FOREGROUND;
  const safeLight =
    parseHexColor(lightCandidate) && relativeLuminance(lightCandidate) > 0.75
      ? lightCandidate
      : LIGHT_FOREGROUND;
  return contrastRatio(bgHex, safeDark) > contrastRatio(bgHex, safeLight) ? safeDark : safeLight;
}

function deriveHoverColor(primary: string): string {
  const rgb = parseHexColor(primary);
  if (!rgb) return primary;
  const isVeryDark = relativeLuminance(primary) < 0.04;
  const adjust = (channel: number) => {
    const next = isVeryDark
      ? Math.round(channel + (255 - channel) * 0.14)
      : Math.round(channel * 0.86);
    return Math.min(255, Math.max(0, next)).toString(16).padStart(2, "0").toUpperCase();
  };
  return `#${adjust(rgb.r)}${adjust(rgb.g)}${adjust(rgb.b)}`;
}

/**
 * Mapeia `STORE_CONFIG.theme` para as variáveis CSS do Tailwind v4 (`@theme inline`).
 * Valores são cores CSS válidas (`#RRGGBB` / função CSS), compatíveis com `var(--primary)`
 * e `color-mix(in oklab, var(--primary) ..., transparent)`.
 */
export function getStoreThemeVariables(
  theme?: Partial<StoreThemeConfig> | null,
): Record<string, string> {
  const source = theme ?? STORE_CONFIG.theme ?? DEFAULT_THEME;
  const primary = normalizeThemeColor(source.primary, DEFAULT_THEME.primary);
  const primaryHover = normalizeThemeColor(source.primaryHover, deriveHoverColor(primary));
  const secondary = normalizeThemeColor(source.secondary, DEFAULT_THEME.secondary);
  const background = normalizeThemeColor(source.background, DEFAULT_THEME.background);
  const surface = normalizeThemeColor(source.surface, DEFAULT_THEME.surface);
  const foreground = normalizeThemeColor(source.foreground, DEFAULT_THEME.foreground);
  const mutedForeground = normalizeThemeColor(
    source.mutedForeground,
    DEFAULT_THEME.mutedForeground,
  );

  const primaryForeground = readableTextOn(primary, foreground, LIGHT_FOREGROUND);
  const secondaryForeground = readableTextOn(secondary, foreground, LIGHT_FOREGROUND);
  const darkBackground = parseHexColor(background) !== null && !isLightColor(background);

  const vars: Record<string, string> = {
    "--primary": primary,
    "--primary-hover": primaryHover,
    "--primary-foreground": primaryForeground,
    "--ring": primary,
    "--secondary": secondary,
    "--secondary-foreground": secondaryForeground,
    "--accent": secondary,
    "--accent-foreground": secondaryForeground,
    "--background": background,
    "--card": background,
    "--card-foreground": foreground,
    "--popover": background,
    "--popover-foreground": foreground,
    "--surface": surface,
    "--muted": surface,
    "--foreground": foreground,
    "--muted-foreground": mutedForeground,
    "--sidebar": surface,
    "--sidebar-foreground": foreground,
    "--sidebar-primary": primary,
    "--sidebar-primary-foreground": primaryForeground,
    "--sidebar-accent": secondary,
    "--sidebar-accent-foreground": secondaryForeground,
    "--sidebar-ring": primary,
  };

  if (darkBackground) {
    vars["--border"] = `color-mix(in srgb, ${foreground} 16%, transparent)`;
    vars["--input"] = `color-mix(in srgb, ${foreground} 20%, transparent)`;
  }

  return vars;
}

export function buildRootThemeCss(
  theme: Partial<StoreThemeConfig> | null | undefined = STORE_CONFIG.theme,
): string {
  const entries = Object.entries(getStoreThemeVariables(theme))
    .map(([key, value]) => `${key}:${value};`)
    .join("");
  return `:root{${entries}}`;
}

export function applyStoreTheme(
  theme: Partial<StoreThemeConfig> | null | undefined = STORE_CONFIG.theme,
  storeName: string = STORE_CONFIG.name,
): void {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  for (const [variable, value] of Object.entries(getStoreThemeVariables(theme))) {
    root.style.setProperty(variable, value);
  }
  if (!document.title.trim() && storeName.trim()) {
    document.title = storeName;
  }
}
