import type { PhysicalStoreConfig } from "@/config/store.config";

export interface ProductCharacteristic {
  attribute: string;
  value: string;
}

export type ProductListingType = "sale" | "rental" | "both";

export interface AdminProduct {
  id: string;
  name: string;
  sku: string;
  category: string;
  material: string;
  price: number;
  sale_price: number;
  is_on_sale: boolean;
  sale_label: string;
  listing_type?: ProductListingType | undefined;
  rental_price?: number | null | undefined;
  rental_period?: string | null | undefined;
  image_url: string;
  images?: string[] | undefined;
  description: string;
  active: boolean;
  featured: boolean;
  in_stock: boolean;
  sold_out?: boolean | undefined;
  soldOut?: boolean | undefined;
  characteristics: ProductCharacteristic[];
  sizes: string[];
}

export type Product = AdminProduct;

export interface CartItem {
  product: AdminProduct;
  quantity: number;
  selectedSize?: string | undefined;
}

export interface Coupon {
  id: string;
  code: string;
  type: "percent" | "fixed";
  value: number;
  min_order_value: number;
  expires_at: string;
  active: boolean;
  allow_on_sale: boolean;
}

export interface Banner {
  id: string;
  image_url: string;
  mobile_image_url?: string | null | undefined;
  alt: string;
  active: boolean;
  filter: string;
  display_order?: number | undefined;
}

export interface StoreAnnouncement {
  active: boolean;
  text: string;
  link: string;
}

export type PromoCtaType = "vitrine" | "whatsapp";

export interface StorePromotion {
  promo_active: boolean;
  promo_badge: string;
  promo_title: string;
  promo_description: string;
  promo_highlight: string;
  promo_cta_label: string;
  promo_cta_type: PromoCtaType;
}

export interface StoreSettings extends StorePromotion {
  announcement_active: boolean;
  announcement_text: string;
  announcement_link: string;
  enable_rental?: boolean | undefined;
}

export interface AdminProfile {
  name: string;
  email: string;
  avatar: string;
}

export interface StoreData {
  products: AdminProduct[];
  coupons: Coupon[];
  banners: Banner[];
  announcement: StoreAnnouncement;
  promotion: StorePromotion;
  enable_rental?: boolean | undefined;
  physicalStore?: PhysicalStoreConfig | undefined;
  profile: AdminProfile;
}
