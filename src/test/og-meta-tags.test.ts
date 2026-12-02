import { afterEach, describe, expect, it } from "vitest";
import {
  STORE_CONFIG,
  getStoreOgImageUrl,
  getStorePublicUrl,
  type StoreConfig,
} from "@/config/store.config";
import { Route as RootRoute } from "@/routes/__root";
import { Route as IndexRoute } from "@/routes/index";

describe("Open Graph and Twitter Card standardized meta tags", () => {
  const prevProdUrl = process.env["VERCEL_PROJECT_PRODUCTION_URL"];
  const prevVercelUrl = process.env["VERCEL_URL"];

  afterEach(() => {
    if (prevProdUrl === undefined) delete process.env["VERCEL_PROJECT_PRODUCTION_URL"];
    else process.env["VERCEL_PROJECT_PRODUCTION_URL"] = prevProdUrl;

    if (prevVercelUrl === undefined) delete process.env["VERCEL_URL"];
    else process.env["VERCEL_URL"] = prevVercelUrl;
  });

  it("resolves canonical HTTPS URL prioritizing siteUrl, Vercel production URL, and slug fallback", () => {
    const withSiteUrl: StoreConfig = {
      ...STORE_CONFIG,
      slug: "fiorella",
      siteUrl: "https://fiorella.com.br/",
    };
    expect(getStorePublicUrl(withSiteUrl)).toBe("https://fiorella.com.br");
    expect(getStoreOgImageUrl(withSiteUrl)).toBe("https://fiorella.com.br/og-image.jpg");

    const withoutSiteUrl: StoreConfig = {
      ...STORE_CONFIG,
      slug: "fiorella",
    };
    delete withoutSiteUrl.siteUrl;

    process.env["VERCEL_PROJECT_PRODUCTION_URL"] = "fiorella-omega.vercel.app";
    expect(getStorePublicUrl(withoutSiteUrl)).toBe("https://fiorella-omega.vercel.app");
    expect(getStoreOgImageUrl(withoutSiteUrl)).toBe("https://fiorella-omega.vercel.app/og-image.jpg");
  });

  it("emits complete WhatsApp/Instagram/Facebook OG and Twitter tags in __root.tsx without index.tsx duplicates", () => {
    process.env["VERCEL_PROJECT_PRODUCTION_URL"] = "minhaloja.vercel.app";

    const headFn = RootRoute.options.head as (() => { meta?: Array<Record<string, string>> }) | undefined;
    expect(headFn).toBeTypeOf("function");

    const headResult = headFn?.();
    const meta = headResult?.meta ?? [];

    const byProp = (prop: string) => meta.find((m) => m["property"] === prop)?.["content"];
    const byName = (name: string) => meta.find((m) => m["name"] === name)?.["content"];
    const titleTag = meta.find((m) => "title" in m)?.["title"];

    expect(titleTag).toBe(`${STORE_CONFIG.name} | Catálogo Oficial`);
    expect(byName("description")).toBe(STORE_CONFIG.hero.subtitle);

    expect(byProp("og:type")).toBe("website");
    expect(byProp("og:site_name")).toBe(STORE_CONFIG.name);
    expect(byProp("og:title")).toBe(`${STORE_CONFIG.name} — Catálogo Oficial`);
    expect(byProp("og:description")).toBe(STORE_CONFIG.hero.subtitle);
    expect(byProp("og:url")).toBe("https://minhaloja.vercel.app");
    expect(byProp("og:image")).toBe("https://minhaloja.vercel.app/og-image.jpg");
    expect(byProp("og:image:secure_url")).toBe("https://minhaloja.vercel.app/og-image.jpg");
    expect(byProp("og:image:type")).toBe("image/jpeg");
    expect(byProp("og:image:width")).toBe("1200");
    expect(byProp("og:image:height")).toBe("630");

    expect(byName("twitter:card")).toBe("summary_large_image");
    expect(byName("twitter:title")).toBe(`${STORE_CONFIG.name} — Catálogo Oficial`);
    expect(byName("twitter:description")).toBe(STORE_CONFIG.hero.subtitle);
    expect(byName("twitter:image")).toBe("https://minhaloja.vercel.app/og-image.jpg");

    // Ensure index.tsx does not emit duplicate OG/Twitter tags
    expect(IndexRoute.options.head).toBeUndefined();
  });

  it("uses /logo.png as official favicon and apple-touch-icon without legacy icon references", () => {
    const headFn = RootRoute.options.head as
      | (() => { links?: Array<Record<string, string>> })
      | undefined;
    const links = headFn?.()?.links ?? [];

    const iconLink = links.find((l) => l["rel"] === "icon");
    const appleIconLink = links.find((l) => l["rel"] === "apple-touch-icon");

    expect(iconLink).toEqual({ rel: "icon", type: "image/png", href: "/logo.png" });
    expect(appleIconLink).toEqual({ rel: "apple-touch-icon", href: "/logo.png" });
    expect(
      links.some((l) =>
        ["/vite.svg", "/favicon.ico", "/favicon.png"].includes(String(l["href"] ?? "")),
      ),
    ).toBe(false);
  });
});
