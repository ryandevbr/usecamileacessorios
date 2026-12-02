import { createFileRoute } from '@tanstack/react-router';
import { Settings } from '@/components/panel/settings';
export const Route = createFileRoute('/configuracoes')({ head: () => ({ meta: [
 {title:'Configurações e sessão | Vitrine Studio'},
 {name:'description',content:'Controle a sessão do Instagram e consulte as conexões do Vitrine Studio.'},
 {property:'og:title',content:'Configurações e sessão | Vitrine Studio'},
 {property:'og:description',content:'Sessão, conexões e cache do seu estúdio de vitrines.'},
 {property:'og:type',content:'website'}, {name:'twitter:card',content:'summary_large_image'},
]}),component:Settings});
