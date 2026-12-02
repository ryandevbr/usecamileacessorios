import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Clock, CreditCard, Instagram, MapPin, MessageCircle, Sparkles, Truck } from "lucide-react";
import { useMemo, useState } from "react";
import { CartDrawer } from "@/components/store/CartDrawer";
import { Header } from "@/components/store/Header";
import { Hero } from "@/components/store/Hero";
import { ProductCard } from "@/components/store/ProductCard";
import { ProductModal } from "@/components/store/ProductModal";
import {
  STORE_CONFIG,
  getWhatsappUrl,
} from "@/config/store.config";
import { PRODUCTS, type Product } from "@/data/catalog";
import { unitPrice } from "@/lib/cart-math";
import {
  isPhysicalStoreActive,
  normalizePhysicalStore,
  resolvePhysicalStoreMapsUrl,
} from "@/lib/physical-store";
import { StoreProvider, useStore } from "@/lib/store-context";
import { useStore as useRemoteStore } from "@/services/storeService";
import type { AdminProduct } from "@/types";
import { isProductSoldOut } from "@/utils/productStatus";

export const Route = createFileRoute("/")({
  validateSearch: (s: Record<string, unknown>): { produto?: string } =>
    typeof s["produto"] === "string" ? { produto: s["produto"] } : {},
  head: () => ({
    meta: [
      { title: `${STORE_CONFIG.name} — Catálogo Online` },
      {
        name: "description",
        content:
          STORE_CONFIG.hero?.subtitle ||
          `Boutique online ${STORE_CONFIG.name} com curadoria exclusiva. Envio para todo o Brasil.`,
      },
      { property: "og:title", content: `${STORE_CONFIG.name} — Lookbook` },
      {
        property: "og:description",
        content:
          STORE_CONFIG.hero?.subtitle ||
          `Moda, acessórios e calçados com curadoria exclusiva na ${STORE_CONFIG.name}.`,
      },
      { property: "og:type", content: "website" },
      { property: "og:image", content: "/og-image.jpg" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:image", content: "/og-image.jpg" },
    ],
  }),
  component: () => (
    <StoreProvider>
      <Page />
    </StoreProvider>
  ),
});

const PERKS = [
  [Truck, "Envio Rápido", "Para todo o Brasil"],
  [Sparkles, "Curadoria Exclusiva", "Peças selecionadas com rigor"],
  [CreditCard, "Facilidade", "Pix, cartão e atendimento direto"],
  [MessageCircle, "Consultoria", "Ajuda personalizada no WhatsApp"],
] as const;

type Filter = { label: string; test: (p: Product) => boolean };

function toStorefrontProduct(p: AdminProduct): Product {
  const safeCharacteristics = (Array.isArray(p?.characteristics) ? p.characteristics : [])
    .map((item: unknown) => {
      if (typeof item === "string") return item.trim();
      if (item && typeof item === "object") {
        const rec = item as { attribute?: unknown; value?: unknown };
        const attr = typeof rec.attribute === "string" ? rec.attribute.trim() : "";
        const val = typeof rec.value === "string" ? rec.value.trim() : "";
        if (attr && val) return `${attr}: ${val}`;
        return val || attr;
      }
      return "";
    })
    .filter(Boolean);
  const safeSizes = Array.isArray(p?.sizes)
    ? p.sizes.filter((s): s is string => typeof s === "string" && s.trim() !== "")
    : [];
  const imageUrl = (p?.image_url ?? "").trim();
  const safeImages =
    Array.isArray(p?.images) && p.images.length > 0
      ? p.images.filter((img): img is string => typeof img === "string" && img.trim() !== "")
      : imageUrl
        ? [imageUrl]
        : [];

  return {
    id: p.id,
    name: p.name ?? "",
    sku: p.sku ?? "",
    category: (p.category ?? "").trim() || "Geral",
    material: (p.material ?? "").trim() || null,
    price: Number.isFinite(Number(p.price)) ? Number(p.price) : 0,
    sale_price:
      p.is_on_sale && Number(p.sale_price) > 0 ? Number(p.sale_price) : null,
    is_on_sale: Boolean(p.is_on_sale && Number(p.sale_price) > 0),
    sale_label: (p.sale_label ?? "").trim() || null,
    listing_type: p.listing_type ?? "sale",
    rental_price: p.rental_price != null && Number(p.rental_price) > 0 ? Number(p.rental_price) : null,
    rental_period: (p.rental_period ?? "").trim() || null,
    image_url: imageUrl || safeImages[0] || "",
    images: safeImages,
    description: p.description ?? "",
    characteristics: safeCharacteristics,
    sizes: safeSizes,
    active: p.active !== false,
    featured: Boolean(p.featured),
    in_stock: Boolean(p.in_stock) && !isProductSoldOut(p),
  };
}

function Page() {
  const { produto } = Route.useSearch();
  const navigate = useNavigate({ from: "/" });
  const { favorites } = useStore();
  const { data: remoteStore, loading: remoteLoading, isRemote } = useRemoteStore({
    scope: "public",
  });
  const [filter, setFilter] = useState("Todos");
  const [q, setQ] = useState("");
  const [sort, setSort] = useState("destaques");

  const safeFavorites = Array.isArray(favorites) ? favorites : [];

  const allProducts = useMemo<Product[]>(() => {
    if (isRemote) {
      const remoteList = Array.isArray(remoteStore?.products) ? remoteStore.products : [];
      return remoteList.map(toStorefrontProduct);
    }
    return Array.isArray(PRODUCTS) ? PRODUCTS : [];
  }, [isRemote, remoteStore?.products]);

  const active = useMemo(() => allProducts.filter((p) => p?.active), [allProducts]);
  const remoteBanners = useMemo(
    () => (isRemote && Array.isArray(remoteStore?.banners) ? remoteStore.banners : undefined),
    [isRemote, remoteStore?.banners],
  );
  const remoteCoupons = useMemo(
    () => (isRemote && Array.isArray(remoteStore?.coupons) ? remoteStore.coupons : undefined),
    [isRemote, remoteStore?.coupons],
  );
  const hasRentalProducts = useMemo(
    () =>
      Boolean(remoteStore?.enable_rental) &&
      active.some((p) => p.listing_type === "rental" || p.listing_type === "both"),
    [active, remoteStore?.enable_rental],
  );

  const filters = useMemo<Filter[]>(() => {
    const uniq = (xs: (string | null | undefined)[]) => [
      ...new Set(xs.filter((x): x is string => typeof x === "string" && x.trim() !== "")),
    ];
    return [
      { label: "Todos", test: () => true },
      { label: "Favoritos", test: (p) => safeFavorites.includes(p.id) },
      { label: "Promoções", test: (p) => Boolean(p.is_on_sale) },
      { label: "Destaques", test: (p) => Boolean(p.featured) },
      ...(hasRentalProducts
        ? [
            {
              label: "Para Alugar",
              test: (p: Product) => p.listing_type === "rental" || p.listing_type === "both",
            },
          ]
        : []),
      ...uniq(active.map((p) => p.category)).map((c) => ({
        label: c,
        test: (p: Product) => p.category === c,
      })),
      ...uniq(active.map((p) => p.material)).map((m) => ({
        label: m,
        test: (p: Product) => p.material === m,
      })),
    ];
  }, [safeFavorites, active, hasRentalProducts]);

  const list = useMemo(() => {
    const f = filters.find((x) => x.label === filter) ?? filters[0];
    const term = q.trim().toLowerCase();
    const r = active.filter(
      (p) =>
        (f ? f.test(p) : true) &&
        (!term ||
          (p.name ?? "").toLowerCase().includes(term) ||
          (p.sku ?? "").toLowerCase().includes(term)),
    );
    if (sort === "menor") r.sort((a, b) => unitPrice(a) - unitPrice(b));
    else if (sort === "maior") r.sort((a, b) => unitPrice(b) - unitPrice(a));
    else r.sort((a, b) => Number(b.featured) - Number(a.featured));
    return r;
  }, [filters, filter, q, sort, active]);

  const open = allProducts.find((p) => p.id === produto) ?? null;
  const openP = (id: string) => navigate({ search: { produto: id } });
  const ps = normalizePhysicalStore(remoteStore?.physicalStore);
  const showPhysicalStore = isPhysicalStoreActive(ps);
  const physicalStoreMapsUrl = resolvePhysicalStoreMapsUrl(ps);
  const scrollTo = () => document.getElementById("colecao")?.scrollIntoView({ behavior: "smooth" });

  return (
    <div className="min-h-screen bg-background text-foreground">
      <Header
        announcement={isRemote ? remoteStore?.announcement : undefined}
        onSearch={(v) => {
          setQ(v);
          setFilter("Todos");
          scrollTo();
        }}
        onFavorites={() => {
          setFilter("Favoritos");
          scrollTo();
        }}
      />
      <main>
        <Hero banners={remoteBanners} products={active} physicalStore={ps} />
        <section className="border-y border-border bg-surface">
          <div className="mx-auto grid max-w-7xl grid-cols-2 gap-6 px-4 py-8 md:grid-cols-4">
            {PERKS.map(([Icon, t, d]) => (
              <div key={t} className="flex items-start gap-3">
                <Icon className="mt-0.5 size-5 shrink-0 text-primary" />
                <div className="min-w-0">
                  <p className="text-sm font-semibold">{t}</p>
                  <p className="text-xs text-muted-foreground">{d}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section id="colecao" className="mx-auto max-w-7xl scroll-mt-20 px-4 py-16">
          <h2 className="font-display text-4xl font-medium md:text-5xl">A Coleção</h2>
          <div className="-mx-4 mt-6 flex gap-3 overflow-x-auto px-4 pb-2">
            {filters.map((f) => {
              const thumb = active.find(f.test)?.image_url ?? active[0]?.image_url ?? "";
              const on = f.label === filter;
              return (
                <button
                  key={f.label}
                  onClick={() => setFilter(f.label)}
                  className={`flex shrink-0 items-center gap-2 rounded-full border py-1 ${
                    thumb ? "pl-1" : "pl-4"
                  } pr-4 text-sm transition ${
                    on
                      ? "border-foreground bg-foreground text-background"
                      : "border-border bg-surface hover:border-foreground"
                  }`}
                >
                  {thumb && <img src={thumb} alt="" className="size-9 rounded-full object-cover" />}
                  {f.label}
                </button>
              );
            })}
          </div>
          <div className="mt-6 flex flex-col gap-3 border-b border-border pb-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-muted-foreground">
              {isRemote && remoteLoading && active.length === 0
                ? "Carregando catálogo..."
                : `${list.length} ${list.length === 1 ? "peça encontrada" : "peças encontradas"}`}
            </p>
            <div className="flex gap-2">
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Buscar por nome ou SKU"
                aria-label="Buscar peças"
                className="min-w-0 flex-1 rounded-md border border-input px-3 py-2 text-sm outline-hidden focus:border-foreground sm:w-64"
              />
              <select
                value={sort}
                onChange={(e) => setSort(e.target.value)}
                aria-label="Ordenar"
                className="rounded-md border border-input bg-background px-3 py-2 text-sm"
              >
                <option value="destaques">Destaques</option>
                <option value="menor">Menor preço</option>
                <option value="maior">Maior preço</option>
              </select>
            </div>
          </div>
          {isRemote && remoteLoading && active.length === 0 ? (
            <p className="py-20 text-center text-muted-foreground">Carregando peças...</p>
          ) : list.length === 0 ? (
            <p className="py-20 text-center text-muted-foreground">Nenhuma peça encontrada.</p>
          ) : (
            <div className="mt-8 grid grid-cols-2 gap-3 gap-y-8 sm:gap-5 sm:gap-y-10 md:grid-cols-3 lg:grid-cols-4">
              {list.map((p) => (
                <ProductCard key={p.id} p={p} onOpen={() => openP(p.id)} />
              ))}
            </div>
          )}
        </section>

        <section id="sobre" className="bg-surface">
          <div className="mx-auto grid max-w-7xl gap-10 px-4 py-20 md:grid-cols-[1.3fr_1fr]">
            <div>
              <p className="text-xs uppercase tracking-[0.3em] text-primary">Sobre a marca</p>
              <h2 className="mt-3 font-display text-5xl font-medium">{STORE_CONFIG.name}</h2>
              <p className="mt-6 max-w-lg leading-relaxed text-muted-foreground">
                Nascemos do desejo de oferecer peças que atravessam estações. Cada peça passa por
                uma curadoria cuidadosa de acabamento e caimento — para que você monte looks
                versáteis, elegantes e com a sua cara.
              </p>
              <p className="mt-4 max-w-lg leading-relaxed text-muted-foreground">
                Atendimento próximo, consultoria pelo WhatsApp e envio para todo o Brasil.
              </p>
            </div>
            {showPhysicalStore && (
              <div className="rounded-xl border border-border bg-background p-6">
                <h3 className="font-display text-2xl">{ps?.title}</h3>
                {(ps?.address || ps?.cityState) && (
                  <p className="mt-4 flex gap-2 text-sm">
                    <MapPin className="size-4 shrink-0 text-primary" />
                    <span>
                      {ps?.address}
                      {ps?.address && ps?.cityState && <br />}
                      {ps?.cityState}
                    </span>
                  </p>
                )}
                {ps?.hours && (
                  <p className="mt-3 flex gap-2 text-sm">
                    <Clock className="size-4 shrink-0 text-primary" />
                    {ps?.hours}
                  </p>
                )}
                <a
                  href={physicalStoreMapsUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-6 inline-block rounded-md bg-primary px-5 py-3 text-xs font-semibold uppercase tracking-widest text-primary-foreground hover:bg-primary-hover"
                >
                  Abrir no Google Maps
                </a>
              </div>
            )}
          </div>
        </section>
      </main>

      <footer className="bg-foreground text-background">
        <div className="mx-auto grid max-w-7xl gap-8 px-4 py-14 md:grid-cols-3">
          <div>
            <p className="font-display text-3xl">{STORE_CONFIG.name}</p>
            <p className="mt-2 text-sm opacity-70">Curadoria exclusiva • Envio para todo o Brasil.</p>
          </div>
          <nav className="flex flex-col gap-2 text-sm opacity-80">
            <a href="#inicio">Início</a>
            <a href="#colecao">Coleção</a>
            <a href="#colecao">Destaques</a>
            <a href="#sobre">Sobre</a>
          </nav>
          <div className="flex flex-col items-start gap-3">
            {STORE_CONFIG.instagramUrl && (
              <a
                href={STORE_CONFIG.instagramUrl}
                target="_blank"
                rel="noreferrer"
                className="flex items-center gap-2 rounded-full border border-background/30 px-4 py-2 text-sm"
              >
                <Instagram className="size-4" /> {STORE_CONFIG.instagramHandle}
              </a>
            )}
            <a
              href={getWhatsappUrl()}
              target="_blank"
              rel="noreferrer"
              className="flex items-center gap-2 rounded-full bg-whatsapp px-4 py-2 text-sm text-whatsapp-foreground"
            >
              <MessageCircle className="size-4" /> {STORE_CONFIG.whatsappDisplay}
            </a>
          </div>
        </div>
        <div className="mx-auto flex max-w-7xl justify-between border-t border-background/15 px-4 py-5 text-xs opacity-60">
          <span>© {STORE_CONFIG.name}</span>
          <Link to="/admin">Painel</Link>
        </div>
      </footer>
      <CartDrawer products={allProducts} remoteCoupons={remoteCoupons} />
      <ProductModal p={open} onClose={() => navigate({ search: {} })} />
    </div>
  );
}
