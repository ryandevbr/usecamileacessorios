import photo1 from '@/assets/jewelry-1.jpg';
import photo2 from '@/assets/jewelry-2.jpg';
import photo3 from '@/assets/jewelry-3.jpg';
import photo4 from '@/assets/jewelry-4.jpg';
import photo5 from '@/assets/jewelry-5.jpg';
import photo6 from '@/assets/jewelry-6.jpg';

// Demo-only adapter. Replace simulate() with fetch() against your Flask base URL.
// No credentials, uploads or requests are sent to external services in this mode.
export const endpoints = {
  autoCatalog: '/api/instagram/auto-catalog',
  enrichCatalog: '/api/instagram/enrich-catalog',
  createStore: '/api/stores/create',
  mockupPitch: '/api/stores/mockup-pitch',
  session: '/api/instagram/session',
  profile: '/api/instagram/profile',
  stores: '/api/stores',
  cache: '/api/images/cache',
} as const;
export const PAGE_SIZE = 30;
export const SAFETY_SECONDS = 4;
export const categories = ['Brincos', 'Colares', 'Pulseiras', 'Anéis', 'Conjuntos'];
export const niches = ['Acessórios & Joias', 'Moda & Vestuário', 'Calçados', 'Outros'];
export type Product = { id: string; image: string; name: string; category: string; price: string; description: string; selected: boolean; soldOut: boolean; resolution: string };
export type Store = { id: string; name: string; handle: string; slug: string; whatsapp: string; city: string; bio: string; niche: string; color: string; logo: string; circular: boolean; banner: number; status: 'Lead' | 'Pitch Enviado' | 'Em Negociação' | 'Fechada'; products: Product[] };
const photos = [photo1, photo2, photo3, photo4, photo5, photo6];
const names = ['Brinco Leque Cravejado', 'Bracelete Orgânico Dourado', 'Colar Gota de Luz', 'Argola Dourada Essencial', 'Anel Duplo Cravejado', 'Colar Duplo Medalha Solar'];
const kinds = ['Brincos', 'Pulseiras', 'Colares', 'Brincos', 'Anéis', 'Colares'];
export function makeProducts(count = 12, offset = 0): Product[] {
  return Array.from({ length: count }, (_, i) => {
    const n = (i + offset) % 6;
    return { id: `product-${offset + i}`, image: photos[n] ?? photo1, name: names[n] ?? 'Joia Dourada', category: kinds[n] ?? 'Brincos', price: ['89,90','129,90','79,90','59,90','69,90','119,90'][n] ?? '89,90', description: 'Banho em ouro 18k com acabamento delicado. Uma peça versátil para iluminar seus melhores momentos.', selected: i < 8, soldOut: false, resolution: n % 2 === 0 ? '1080 × 1350' : '1320 × 2347' };
  });
}
export const initialStore: Store = { id: 'demo-vlie', name: 'Vlie Acessórios', handle: 'vlie.acessorios', slug: 'vlieacessorios', whatsapp: '(11) 99999-1234', city: 'São Paulo, SP', bio: 'Peças que contam histórias. Acessórios delicados para realçar a sua essência. ✨', niche: niches[0] ?? 'Acessórios & Joias', color: 'emerald', logo: '', circular: true, banner: 0, status: 'Lead', products: makeProducts() };
export const initialStores: Store[] = [
  { ...initialStore, id: 'store-1', name: 'Aurora Semijoias', handle: 'aurora.semijoias', slug: 'aurorasemijoias', products: makeProducts(24), status: 'Pitch Enviado', color: 'rose' },
  { ...initialStore, id: 'store-2', name: 'Vlie Acessórios', products: makeProducts(18), status: 'Lead' },
  { ...initialStore, id: 'store-3', name: 'Luna Concept', handle: 'luna.concept', slug: 'lunaconcept', products: makeProducts(32), status: 'Fechada', color: 'indigo' },
  { ...initialStore, id: 'store-4', name: 'Essência Joias', handle: 'essencia.joias', slug: 'essenciajoias', products: makeProducts(21), status: 'Em Negociação', color: 'amber' },
  { ...initialStore, id: 'store-5', name: 'Belle Atelier', handle: 'belle.atelier', slug: 'belleatelier', products: makeProducts(16), status: 'Lead', color: 'rose' },
];
const simulate = async <T,>(value: T, delay = 700): Promise<T> => { await new Promise(resolve => setTimeout(resolve, delay)); return value; };
export function storeUrl(store: Pick<Store, 'slug'>) { return `https://${store.slug}.vercel.app`; }
export function maskPhone(value: string) {
  const digits = value.replace(/\D/g, '').slice(0, 11);
  if (!digits) return '';
  return `(${digits.slice(0, 2)}${digits.length > 2 ? ') ' : ''}${digits.slice(2, 7)}${digits.length > 7 ? '-' : ''}${digits.slice(7)}`;
}
export function enrichProducts(products: Product[]): Product[] {
  return products.map((product, i) => product.selected ? { ...product, name: names[i % 6] ?? product.name, category: kinds[i % 6] ?? product.category, description: `${names[i % 6] ?? product.name} com banho em ouro 18k e acabamento premium. Design leve e hipoalergênico, perfeito para compor looks do dia a dia ou ocasiões especiais. Acompanha embalagem para presente. Cuidados: evite contato com perfumes e água.` } : product);
}
export function metrics(stores: Store[]) { return { total: stores.length, awaiting: stores.filter(s => s.status === 'Lead').length, negotiating: stores.filter(s => s.status === 'Em Negociação' || s.status === 'Pitch Enviado').length, closed: stores.filter(s => s.status === 'Fechada').length }; }
export const panelApi = {
  searchProfile: (handle: string) => simulate({ name: handle === 'vlie.acessorios' ? 'Vlie Acessórios' : handle.replace(/[._]/g, ' ').replace(/\b\w/g, c => c.toUpperCase()), bio: initialStore.bio, followers: '12,4 mil', logo: '' }),
  autoCatalog: (_handle: string, offset = 0) => simulate(makeProducts(PAGE_SIZE, offset), 1100),
  manualCatalog: (links: string[], offset: number) => simulate(makeProducts(links.length, offset)),
  enrichCatalog: (products: Product[]) => simulate(enrichProducts(products), 1500),
  createStore: (store: Store) => simulate({ ...store, id: `store-${Date.now()}`, products: store.products.filter(p => p.selected) }, 500),
  mockupPitch: (store: Store) => simulate([
    `Oi! Tudo bem? Encontrei a ${store.name} no Instagram e adorei as peças! ✨\n\nPreparei uma vitrine online exclusiva para vocês, com catálogo organizado e pedidos direto pelo WhatsApp.\n\nOlha como ficou: ${storeUrl(store)}\n\nPosso te mostrar como ela pode facilitar suas vendas?`,
    `A ${store.name} ganhou uma nova vitrine! ✨\nSeu catálogo, disponível a qualquer hora e em qualquer tela.\nConheça: ${storeUrl(store)}`,
    `Olá, equipe ${store.name}! Que tal transformar visitas do Instagram em pedidos? 🚀\n\nMontei uma vitrine com suas peças e compra pelo WhatsApp: ${storeUrl(store)}\n\nSem precisar enviar foto por foto. Vamos conversar?`,
  ], 300),
  saveSession: (cookie: string) => simulate({ active: cookie.trim().length > 0 }),
  clearCache: () => simulate({ cleared: true }),
  updateStore: (store: Store) => simulate(store, 400),
  deleteStore: (id: string) => simulate({ id }, 300),
};
