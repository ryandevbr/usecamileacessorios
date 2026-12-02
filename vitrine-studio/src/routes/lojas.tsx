import { createFileRoute } from '@tanstack/react-router';
import { StoreManagement } from '@/components/panel/store-management';
export const Route = createFileRoute('/lojas')({ head: () => ({ meta: [
 {title:'Lojas criadas | Vitrine Studio'},
 {name:'description',content:'Gerencie vitrines, produtos, catálogos e abordagens comerciais no Vitrine Studio.'},
 {property:'og:title',content:'Lojas criadas | Vitrine Studio'},
 {property:'og:description',content:'Seu portfólio de lojas e negociações em um único painel.'},
 {property:'og:type',content:'website'}, {name:'twitter:card',content:'summary_large_image'},
]}),component:StoreManagement});
