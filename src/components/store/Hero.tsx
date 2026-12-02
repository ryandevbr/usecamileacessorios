import { MapPin, Pause, Play } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import {
  STORE_CONFIG,
  getHeroImages,
  getWhatsappUrl,
  type PhysicalStoreConfig,
} from "@/config/store.config";
import { PRODUCTS, type Product } from "@/data/catalog";
import {
  isPhysicalStoreActive,
  normalizePhysicalStore,
  resolvePhysicalStoreMapsUrl,
} from "@/lib/physical-store";
import type { Banner } from "@/types";

interface HeroProps {
  banners?: Banner[] | undefined;
  products?: Product[] | undefined;
  physicalStore?: Partial<PhysicalStoreConfig> | null | undefined;
}

export function Hero({ banners, products = PRODUCTS, physicalStore }: HeroProps) {
  const slides = useMemo(() => {
    const remoteBannerImages = (Array.isArray(banners) ? banners : [])
      .filter((b) => b?.active && typeof b.image_url === "string" && b.image_url.trim() !== "")
      .map((b) => b.image_url.trim());
    if (remoteBannerImages.length > 0) return remoteBannerImages;

    const configImages = getHeroImages();
    if (configImages.length > 0) return configImages;

    const safeProducts = Array.isArray(products) ? products : [];
    const featuredImages = safeProducts
      .filter((p) => p?.active && p?.featured && typeof p.image_url === "string" && p.image_url.trim() !== "")
      .map((p) => p.image_url.trim())
      .slice(0, 5);
    if (featuredImages.length > 0) return featuredImages;

    return safeProducts
      .filter((p) => p?.active && typeof p.image_url === "string" && p.image_url.trim() !== "")
      .map((p) => p.image_url.trim())
      .slice(0, 5);
  }, [banners, products]);

  const [i, setI] = useState(0);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    if (typeof window !== "undefined" && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setPlaying(true);
    }
  }, []);

  useEffect(() => {
    if (!playing || slides.length <= 1) return;
    const t = setInterval(() => setI((v) => (v + 1) % slides.length), 5000);
    return () => clearInterval(t);
  }, [playing, slides.length]);

  const currentIndex = slides.length > 0 ? i % slides.length : 0;
  const hero = STORE_CONFIG.hero;
  const ps = normalizePhysicalStore(physicalStore);
  const showPhysicalStore = isPhysicalStoreActive(ps);
  const physicalStoreMapsUrl = resolvePhysicalStoreMapsUrl(ps);

  return (
    <section
      id="inicio"
      className="mx-auto grid max-w-7xl items-center gap-10 px-4 py-10 md:grid-cols-[1.1fr_1fr] md:py-16"
    >
      <div>
        {hero?.badge && (
          <span className="inline-block rounded-full border border-border px-3 py-1 text-xs tracking-wide">
            {hero.badge}
          </span>
        )}
        <h1 className="mt-6 font-display text-5xl font-medium leading-[1.02] tracking-tight text-balance md:text-7xl">
          {hero?.title ?? STORE_CONFIG.name}
        </h1>
        {hero?.subtitle && (
          <p className="mt-6 max-w-md text-base text-muted-foreground">{hero.subtitle}</p>
        )}
        <div className="mt-8 flex flex-wrap gap-3">
          <a
            href="#colecao"
            className="rounded-md bg-primary px-6 py-3.5 text-sm font-semibold uppercase tracking-widest text-primary-foreground transition hover:bg-primary-hover"
          >
            Explorar coleção
          </a>
          <a
            href={getWhatsappUrl()}
            target="_blank"
            rel="noreferrer"
            className="rounded-md border border-foreground px-6 py-3.5 text-sm font-semibold uppercase tracking-widest transition hover:bg-surface"
          >
            Atendimento WhatsApp
          </a>
        </div>
        {showPhysicalStore && (
          <a
            href={physicalStoreMapsUrl}
            target="_blank"
            rel="noreferrer"
            className="mt-6 inline-flex items-center gap-1.5 text-sm text-muted-foreground underline-offset-4 hover:underline"
          >
            <MapPin className="size-4" /> {[ps?.address, ps?.cityState].filter(Boolean).join(" • ")}
          </a>
        )}
      </div>
      <div className="relative aspect-[4/5] overflow-hidden rounded-2xl bg-surface">
        {slides.length > 0 ? (
          slides.map((s, k) => (
            <img
              key={`${s}-${k}`}
              src={s}
              alt={`Campanha ${STORE_CONFIG.name}`}
              fetchPriority={k === 0 ? "high" : "auto"}
              className={`absolute inset-0 size-full object-cover transition-opacity duration-1000 ${
                k === currentIndex ? "opacity-100" : "opacity-0"
              }`}
            />
          ))
        ) : (
          <div className="grid size-full place-items-center p-8 text-center">
            <span className="font-display text-3xl text-muted-foreground/70">
              {STORE_CONFIG.name}
            </span>
          </div>
        )}
        {slides.length > 1 && (
          <div className="absolute right-4 top-4 flex items-center gap-2">
            {slides.map((s, k) => (
              <button
                key={`${s}-${k}`}
                aria-label={`Slide ${k + 1}`}
                onClick={() => setI(k)}
                className={`h-1.5 rounded-full bg-background transition-all ${
                  k === currentIndex ? "w-6" : "w-1.5 opacity-60"
                }`}
              />
            ))}
            <button
              aria-label={playing ? "Pausar" : "Reproduzir"}
              onClick={() => setPlaying((p) => !p)}
              className="grid size-7 place-items-center rounded-full bg-background/80 text-foreground"
            >
              {playing ? <Pause className="size-3" /> : <Play className="size-3" />}
            </button>
          </div>
        )}
        <div className="absolute bottom-4 left-4 right-4 rounded-lg bg-background/90 px-4 py-3 text-center text-xs font-medium tracking-wide backdrop-blur-sm">
          Curadoria Exclusiva • Envio para todo o Brasil
        </div>
      </div>
    </section>
  );
}
