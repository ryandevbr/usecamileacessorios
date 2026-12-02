import dress from "@/assets/dress.jpg";
import set from "@/assets/set.jpg";
import bag from "@/assets/bag.jpg";
import earrings from "@/assets/earrings.jpg";
import necklace from "@/assets/necklace.jpg";
import sandal from "@/assets/sandal.jpg";
import sneaker from "@/assets/sneaker.jpg";
import blouse from "@/assets/blouse.jpg";

export interface Product {
  id: string;
  name: string;
  sku: string;
  category: string;
  material: string | null;
  price: number;
  sale_price: number | null;
  is_on_sale: boolean;
  sale_label: string | null;
  listing_type: "sale" | "rental" | "both";
  rental_price: number | null;
  rental_period: string | null;
  image_url: string;
  images?: string[] | undefined;
  description: string;
  characteristics: string[];
  sizes: string[];
  active: boolean;
  featured: boolean;
  in_stock: boolean;
}

const base = { sale_price: null, is_on_sale: false, sale_label: null, listing_type: "sale" as const, rental_price: null, rental_period: null, active: true, featured: false, in_stock: true };

export const PRODUCTS: Product[] = [
  { ...base, id: "vestido-linho-areia", name: "Vestido Midi Linho Areia", sku: "RB-VES-001", category: "Vestidos", material: "Linho", price: 289.9, sale_price: 229.9, is_on_sale: true, sale_label: "Promoção", featured: true, image_url: dress, description: "Vestido midi em linho puro com caimento fluido, alças finas e fenda lateral discreta. Ideal para dias quentes e eventos ao ar livre.", characteristics: ["100% linho", "Forro em viscose", "Fenda lateral", "Lavar à mão"], sizes: ["P", "M", "G"] },
  { ...base, id: "conjunto-tricot-caramelo", name: "Conjunto Tricô Caramelo", sku: "RB-CON-002", category: "Conjuntos", material: "Tricô", price: 349.9, featured: true, image_url: set, description: "Conjunto de cardigã e saia midi em tricô macio, tons caramelo. Elegância confortável do dia à noite.", characteristics: ["Cardigã com botões", "Saia com cós elástico", "Fio de algodão"], sizes: ["P", "M", "G"] },
  { ...base, id: "blusa-cetim-marfim", name: "Blusa Cetim Marfim", sku: "RB-BLU-003", category: "Blusas", material: "Cetim", price: 159.9, image_url: blouse, description: "Blusa em cetim acetinado com gola padre e mangas amplas. Combina com alfaiataria e jeans.", characteristics: ["Toque acetinado", "Botões forrados", "Modelagem soltinha"], sizes: ["P", "M", "G"] },
  { ...base, id: "bolsa-couro-caramelo", name: "Bolsa Estruturada Couro", sku: "RB-BOL-004", category: "Bolsas", material: "Couro", price: 399.9, featured: true, image_url: bag, description: "Bolsa estruturada em couro legítimo com alça de mão e alça transversal removível.", characteristics: ["Couro legítimo", "Forro interno", "Alça removível", "Fecho magnético"], sizes: ["Único"] },
  { ...base, id: "argola-prata-925", name: "Argola Prata 925 Clássica", sku: "RB-BRI-005", category: "Brincos", material: "Prata 925", price: 129.9, sale_price: 99.9, is_on_sale: true, sale_label: "Promoção", image_url: earrings, description: "Argolas médias em prata 925 legítima, polidas à mão. Antialérgicas e atemporais.", characteristics: ["Prata 925 certificada", "Antialérgico", "Acompanha certificado", "Diâmetro 3cm"], sizes: ["Único"] },
  { ...base, id: "colar-ponto-luz", name: "Colar Ponto de Luz Dourado", sku: "RB-COL-006", category: "Colares", material: "Semijoia", price: 89.9, featured: true, image_url: necklace, description: "Colar delicado com pingente ponto de luz, banhado a ouro 18k com 10 milésimos.", characteristics: ["Banho ouro 18k", "Corrente 45cm", "Zircônia cristal", "Garantia 1 ano"], sizes: ["Único"] },
  { ...base, id: "sandalia-tiras-couro", name: "Sandália Rasteira Tiras", sku: "RB-SAN-007", category: "Sandálias", material: "Couro", price: 189.9, image_url: sandal, description: "Rasteira em couro com tiras finas e fivela ajustável. Conforto e elegância minimalista.", characteristics: ["Couro natural", "Palmilha acolchoada", "Solado antiderrapante"], sizes: ["35", "36", "37", "38", "39"] },
  { ...base, id: "tenis-branco-caramelo", name: "Tênis Couro Branco & Caramelo", sku: "RB-TEN-008", category: "Tênis", material: "Couro", price: 279.9, sale_price: 239.9, is_on_sale: true, sale_label: "Promoção", featured: true, image_url: sneaker, description: "Tênis casual em couro branco com detalhes caramelo. O par perfeito para o dia a dia.", characteristics: ["Couro", "Palmilha em látex", "Cadarço encerado"], sizes: ["35", "36", "37", "38", "39"] },
  { ...base, id: "vestido-linho-festa", name: "Vestido Linho Longo (Aluguel)", sku: "RB-VES-009", category: "Vestidos", material: "Linho", price: 489.9, listing_type: "rental", rental_price: 149.9, rental_period: "por 3 dias", image_url: dress, description: "Versão longa do nosso vestido de linho, disponível para aluguel em eventos especiais.", characteristics: ["Comprimento longo", "Ajuste incluso", "Higienização inclusa"], sizes: ["P", "M", "G"] },
  { ...base, id: "argola-prata-mini", name: "Mini Argola Prata 925", sku: "RB-BRI-010", category: "Brincos", material: "Prata 925", price: 79.9, in_stock: false, image_url: earrings, description: "Mini argolas em prata 925 para uso diário ou segundo furo.", characteristics: ["Prata 925", "Antialérgico", "Diâmetro 1,2cm"], sizes: ["Único"] },
];
