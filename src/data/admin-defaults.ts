import {
  getDefaultAnnouncement,
  getDefaultBannerAlt,
  getHeroImages,
  getStoreCoupons,
  getStoreEnableRental,
} from "@/config/store.config";
import { PRODUCTS, type Product as CatalogProduct } from "@/data/catalog";
import { normalizePhysicalStore } from "@/lib/physical-store";
import type {
  AdminProduct,
  Banner,
  Coupon,
  StoreData,
  StorePromotion,
} from "@/types";

export const defaultPromotion: StorePromotion = {
  promo_active: false,
  promo_badge: "CAMPANHA ESPECIAL",
  promo_title: "",
  promo_description: "",
  promo_highlight: "",
  promo_cta_label: "Aproveitar promoção",
  promo_cta_type: "vitrine",
};

export const emptyStoreData: StoreData = {
  products: [],
  coupons: [],
  banners: [],
  announcement: { active: false, text: "", link: "#colecao" },
  promotion: { ...defaultPromotion },
  enable_rental: getStoreEnableRental(),
  physicalStore: normalizePhysicalStore(),
  profile: { name: "Administradora", email: "", avatar: "" },
};

function catalogToAdminProduct(item: CatalogProduct): AdminProduct {
  const safeCharacteristics = Array.isArray(item.characteristics) ? item.characteristics : [];
  const safeSizes = Array.isArray(item.sizes) ? [...item.sizes] : [];
  const imageUrl = item.image_url ?? "";
  return {
    id: item.id,
    name: item.name ?? "",
    sku: item.sku ?? "",
    category: item.category || "Geral",
    material: item.material ?? "",
    price: Number(item.price ?? 0),
    sale_price: Number(item.sale_price ?? 0),
    is_on_sale: Boolean(item.is_on_sale),
    sale_label: item.sale_label ?? "",
    listing_type: item.listing_type ?? "sale",
    rental_price: item.rental_price ?? null,
    rental_period: item.rental_period ?? null,
    image_url: imageUrl,
    images: imageUrl ? [imageUrl] : [],
    description: item.description ?? "",
    active: item.active !== false,
    featured: Boolean(item.featured),
    in_stock: item.in_stock !== false,
    characteristics: safeCharacteristics.map((text, index) => ({
      attribute: `Detalhe ${index + 1}`,
      value: text,
    })),
    sizes: safeSizes,
  };
}

const defaultBannerAlt = getDefaultBannerAlt();

const initialBanners: Banner[] = getHeroImages().map((imageUrl, idx) => ({
  id: `hero-${idx + 1}`,
  image_url: imageUrl,
  mobile_image_url: null,
  alt: defaultBannerAlt,
  active: true,
  filter: "",
  display_order: idx,
}));

const initialCoupons: Coupon[] = Object.entries(getStoreCoupons()).map(([code, value], idx) => ({
  id: `coupon-${idx + 1}`,
  code: code.toUpperCase().replace(/\s/g, ""),
  type: "percent",
  value: Number(value) || 0,
  min_order_value: 0,
  expires_at: "",
  active: true,
  allow_on_sale: false,
}));

export const initialAdminStoreData: StoreData = {
  products: (Array.isArray(PRODUCTS) ? PRODUCTS : []).map(catalogToAdminProduct),
  coupons: initialCoupons,
  banners: initialBanners,
  announcement: {
    active: Boolean(getDefaultAnnouncement()),
    text: getDefaultAnnouncement(),
    link: "#colecao",
  },
  promotion: { ...defaultPromotion },
  enable_rental: getStoreEnableRental(),
  physicalStore: normalizePhysicalStore(),
  profile: { name: "Administradora", email: "", avatar: "" },
};

export const money = (n: number) =>
  (Number.isFinite(n) ? n : 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

export const priceOf = (p: AdminProduct) => (p.is_on_sale ? p.sale_price : p.price);
