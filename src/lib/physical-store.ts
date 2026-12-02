import { STORE_CONFIG, type PhysicalStoreConfig } from "@/config/store.config";

export const DEFAULT_PHYSICAL_STORE: PhysicalStoreConfig = {
  active: false,
  title: "",
  address: "",
  cityState: "",
  hours: "",
  mapsQuery: "",
  mapsUrl: "",
};

function cleanStr(value: unknown, fallback = ""): string {
  return typeof value === "string" ? value : fallback;
}

/**
 * Mescla `DEFAULT_PHYSICAL_STORE` <- `STORE_CONFIG.physicalStore` <- `base` <- `override`
 * sem jamais retornar `undefined` ou permitir que valores `null`/`undefined` apaguem padrões.
 */
export function normalizePhysicalStore(
  override?: Partial<PhysicalStoreConfig> | null,
  base?: Partial<PhysicalStoreConfig> | null,
): PhysicalStoreConfig {
  const configPs = (STORE_CONFIG as { physicalStore?: Partial<PhysicalStoreConfig> | null })
    .physicalStore;
  const safeConfigPs = configPs && typeof configPs === "object" ? configPs : {};
  const safeBase = base && typeof base === "object" ? base : {};
  const safeOverride = override && typeof override === "object" ? override : {};

  const active =
    typeof safeOverride.active === "boolean"
      ? safeOverride.active
      : typeof safeBase.active === "boolean"
        ? safeBase.active
        : Boolean(safeConfigPs.active ?? DEFAULT_PHYSICAL_STORE.active);

  const pick = (key: "title" | "address" | "cityState" | "hours" | "mapsQuery" | "mapsUrl") => {
    const ov = safeOverride[key];
    if (typeof ov === "string") return ov;
    const bs = safeBase[key];
    if (typeof bs === "string") return bs;
    const cf = safeConfigPs[key];
    if (typeof cf === "string") return cf;
    return cleanStr(DEFAULT_PHYSICAL_STORE[key], "");
  };

  return {
    active,
    title: pick("title"),
    address: pick("address"),
    cityState: pick("cityState"),
    hours: pick("hours"),
    mapsQuery: pick("mapsQuery"),
    mapsUrl: pick("mapsUrl"),
  };
}

export function isPhysicalStoreActive(
  store?: Partial<PhysicalStoreConfig> | null,
): boolean {
  const ps = store ? normalizePhysicalStore(store) : normalizePhysicalStore();
  return Boolean(ps.active);
}

/**
 * Resolve a URL do Google Maps com encadeamento opcional e fallback seguro.
 * Independente de `store.config.ts` para resistir a reescritas automáticas da fábrica de lojas.
 */
export function resolvePhysicalStoreMapsUrl(
  store?: Partial<PhysicalStoreConfig> | null,
): string {
  const ps = normalizePhysicalStore(store);
  const directUrl = (ps?.mapsUrl || "").trim();
  if (/^https?:\/\//i.test(directUrl)) return directUrl;

  const query =
    (ps?.mapsQuery || "").trim() ||
    [ps?.address, ps?.cityState]
      .filter((part): part is string => typeof part === "string" && part.trim() !== "")
      .join(", ");

  if (/^https?:\/\//i.test(query)) return query;
  if (!query) return "https://www.google.com/maps";

  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
}
