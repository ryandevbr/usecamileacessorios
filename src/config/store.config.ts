import hero1 from "@/assets/hero1.jpg";
import hero2 from "@/assets/hero2.jpg";

export type StoreNiche = "moda" | "calcados" | "acessorios";

export interface PhysicalStoreConfig {
  active: boolean;
  title: string;
  address: string;
  cityState: string;
  hours?: string | undefined;
  mapsQuery?: string | undefined;
  mapsUrl?: string | undefined;
  hasPhysicalStore?: boolean | undefined;
}

export const DEFAULT_PHYSICAL_STORE: PhysicalStoreConfig = {
  active: false,
  title: "",
  address: "",
  cityState: "",
  hours: "",
  mapsQuery: "",
  mapsUrl: "",
};

export interface StoreThemeConfig {
  primary: string;
  primaryHover: string;
  secondary: string;
  background: string;
  surface: string;
  foreground: string;
  mutedForeground: string;
}

export interface StoreHeroConfig {
  images?: string[] | undefined;
  badge: string;
  title: string;
  subtitle: string;
}

export interface StoreConfig {
  slug: string;
  siteUrl?: string | undefined;
  name: string;
  niche: StoreNiche;
  enableAiDemoPricing?: boolean | undefined;
  enable_rental?: boolean | undefined;
  whatsapp: string;
  whatsappDisplay: string;
  instagramHandle: string;
  instagramUrl: string;
  physicalStore?: PhysicalStoreConfig | undefined;
  theme: StoreThemeConfig;
  hero: StoreHeroConfig;
  defaultAnnouncement?: string | undefined;
  coupons?: Record<string, number> | undefined;
  giftThreshold?: number | undefined;
  giftLabel?: string | undefined;
}

export const STORE_CONFIG = {
  slug: import.meta.env.VITE_STORE_SLUG || "usecamileacessorios",
  siteUrl: "https://usecamileacessorios.vercel.app",
  name: "usecamileacessorios",
  niche: "acessorios" as StoreNiche,
  enableAiDemoPricing: true,
  whatsapp: "",
  whatsappDisplay: "",
  instagramHandle: "",
  instagramUrl: "",
  physicalStore: {
    active: false,
    title: "",
    address: "",
    cityState: "",
    hours: "",
    mapsQuery: "",
    mapsUrl: "",
  },
  theme: {
    primary: "#8B6239",
    primaryHover: "#71502e",
    secondary: "#D6B3AD",
    background: "#FBF8F7",
    surface: "#F4ECEA",
    foreground: "#2C221E",
    mutedForeground: "#6E5D56",
  },
  hero: {
    badge: "",
    title: "",
    subtitle: "",
  },
  defaultAnnouncement: "",
};

const safeConfig = (): Partial<StoreConfig> => STORE_CONFIG as Partial<StoreConfig>;

export const ACTIVE_STORE_SLUG =
  String(safeConfig().slug ?? "").trim().toLowerCase() || "ryan-boutique";

export function getHeroImages(): string[] {
  const imgs = safeConfig().hero?.images;
  return Array.isArray(imgs)
    ? imgs.filter((item): item is string => typeof item === "string" && item.trim() !== "")
    : [];
}

export function getStoreCoupons(): Record<string, number> {
  const raw = safeConfig().coupons;
  return raw && typeof raw === "object" ? raw : { PRIMEIRACOMPRA: 10 };
}

export function getGiftThreshold(): number {
  const val = Number(safeConfig().giftThreshold);
  return Number.isFinite(val) && val > 0 ? val : 250;
}

export function getGiftLabel(): string {
  const label = String(safeConfig().giftLabel ?? "").trim();
  return label || "Brinde especial";
}

export function getDefaultAnnouncement(): string {
  return String(safeConfig().defaultAnnouncement ?? "").trim();
}

export function getStoreEnableRental(): boolean {
  return Boolean(safeConfig().enable_rental ?? false);
}

export function getPhysicalStore(
  config: Partial<StoreConfig> = safeConfig(),
): PhysicalStoreConfig {
  const raw = config?.physicalStore;
  const safeRaw: Partial<PhysicalStoreConfig> = raw && typeof raw === "object" ? raw : {};
  return {
    ...DEFAULT_PHYSICAL_STORE,
    ...safeRaw,
    active: Boolean(safeRaw.active),
    title: String(safeRaw.title ?? ""),
    address: String(safeRaw.address ?? ""),
    cityState: String(safeRaw.cityState ?? ""),
    hours: String(safeRaw.hours ?? ""),
    mapsQuery: String(safeRaw.mapsQuery ?? ""),
    mapsUrl: String(safeRaw.mapsUrl ?? ""),
  };
}

export const QUICK_SIZES = [
  "PP",
  "P",
  "M",
  "G",
  "GG",
  "G1",
  "Tamanho Único",
  "36",
  "38",
  "40",
  "42",
  "44",
] as const;

export const SHOE_SIZES = [
  "33",
  "34",
  "35",
  "36",
  "37",
  "38",
  "39",
  "40",
  "41",
  "42",
] as const;

export interface NicheCatalogDefaults {
  categories: readonly string[];
  materials: readonly string[];
}

export const NICHE_CATALOG_DEFAULTS: Record<StoreNiche, NicheCatalogDefaults> = {
  acessorios: {
    categories: ["Anéis", "Colares", "Brincos", "Pulseiras", "Tornozeleiras", "Conjuntos"],
    materials: ["Prata 925", "Semijoia", "Folheado", "Aço Inox", "Bijuteria Fina"],
  },
  moda: {
    categories: [
      "Vestidos",
      "Conjuntos",
      "Blusas & Croppeds",
      "Calças",
      "Shorts & Saias",
      "Macaquinhos & Macacões",
      "Tricot & Inverno",
      "Moda Praia",
    ],
    materials: [
      "Alfaiataria",
      "Linho",
      "Viscolinho",
      "Algodão",
      "Crepe",
      "Canelado",
      "Tricot",
      "Jeans",
      "Poliamida",
    ],
  },
  calcados: {
    categories: [
      "Sandálias",
      "Rasteiras",
      "Tênis",
      "Botas",
      "Scarpins",
      "Sapatilhas",
      "Mules & Tamancos",
      "Chinelos & Slides",
    ],
    materials: [
      "Couro",
      "Couro Sintético",
      "Camurça",
      "Nobuck",
      "Verniz",
      "Napa",
      "Têxtil / Malha",
      "Borracha / EVA",
    ],
  },
};

export const NICHE_DEFAULT_CATEGORIES: Record<StoreNiche, readonly string[]> = {
  acessorios: NICHE_CATALOG_DEFAULTS.acessorios.categories,
  moda: NICHE_CATALOG_DEFAULTS.moda.categories,
  calcados: NICHE_CATALOG_DEFAULTS.calcados.categories,
};

export const NICHE_DEFAULT_MATERIALS: Record<StoreNiche, readonly string[]> = {
  acessorios: NICHE_CATALOG_DEFAULTS.acessorios.materials,
  moda: NICHE_CATALOG_DEFAULTS.moda.materials,
  calcados: NICHE_CATALOG_DEFAULTS.calcados.materials,
};

export function isFashionNiche(niche: StoreNiche = STORE_CONFIG.niche): boolean {
  return niche === "moda";
}

export function isFootwearNiche(niche: StoreNiche = STORE_CONFIG.niche): boolean {
  return niche === "calcados";
}

export function supportsSizes(niche: StoreNiche = STORE_CONFIG.niche): boolean {
  return niche === "moda" || niche === "calcados";
}

export function getQuickSizesForNiche(niche: StoreNiche = STORE_CONFIG.niche): readonly string[] {
  return niche === "calcados" ? SHOE_SIZES : QUICK_SIZES;
}

export function getNicheDisplayName(niche: StoreNiche = STORE_CONFIG.niche): string {
  if (niche === "moda") return "Moda Feminina";
  if (niche === "calcados") return "Calçados";
  return "Acessórios";
}

export function getMaterialLabel(niche: StoreNiche = STORE_CONFIG.niche): "Tecido" | "Material" {
  return niche === "moda" ? "Tecido" : "Material";
}

export function getMaterialLabelPlural(
  niche: StoreNiche = STORE_CONFIG.niche,
): "Tecidos" | "Materiais" {
  return niche === "moda" ? "Tecidos" : "Materiais";
}

export function getDefaultBannerAlt(storeName: string = STORE_CONFIG.name): string {
  return `Banner ${storeName}`;
}

export function toggleQuickSize(currentSizes: string[] | null | undefined, size: string): string[] {
  const safeCurrent = Array.isArray(currentSizes) ? currentSizes : [];
  const exists = safeCurrent.includes(size);
  const next = exists ? safeCurrent.filter((item) => item !== size) : [...safeCurrent, size];
  const canonical = [
    ...QUICK_SIZES,
    ...SHOE_SIZES.filter((s) => !(QUICK_SIZES as readonly string[]).includes(s)),
  ];
  const orderIndex = new Map<string, number>(canonical.map((label, index) => [label, index]));
  return [...next].sort((a, b) => {
    const idxA = orderIndex.get(a);
    const idxB = orderIndex.get(b);
    if (idxA !== undefined && idxB !== undefined) return idxA - idxB;
    if (idxA !== undefined) return -1;
    if (idxB !== undefined) return 1;
    return a.localeCompare(b, "pt-BR");
  });
}

export function getWhatsappUrl(message?: string): string {
  const digits = String(safeConfig().whatsapp ?? "").replace(/\D/g, "");
  const base = `https://wa.me/${digits}`;
  return message ? `${base}?text=${encodeURIComponent(message)}` : base;
}

export function hasActivePhysicalStore(
  config: Partial<StoreConfig> = safeConfig(),
): boolean {
  return Boolean(config?.physicalStore?.active);
}

export function getPhysicalStoreMapsUrl(store: PhysicalStoreConfig): string {
  const directUrl = (store.mapsUrl || "").trim();
  if (/^https?:\/\//i.test(directUrl)) return directUrl;
  const query = store.mapsQuery.trim() || [store.address, store.cityState].filter(Boolean).join(", ");
  if (/^https?:\/\//i.test(query)) return query;
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
}
