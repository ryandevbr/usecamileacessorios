import { createFileRoute } from '@tanstack/react-router';
import { Builder } from '@/components/panel/builder';
export const Route = createFileRoute('/')({
  head: () => ({ meta: [
    { title: 'Criar nova loja | Vitrine Studio' },
    { name: 'description', content: 'Configure sua loja, selecione produtos do Instagram e prepare sua vitrine com o Vitrine Studio.' },
    { property: 'og:title', content: 'Criar nova loja | Vitrine Studio' },
    { property: 'og:description', content: 'Seu estúdio de criação de vitrines online a partir do Instagram.' },
    { property: 'og:type', content: 'website' },
    { name: 'twitter:card', content: 'summary_large_image' },
  ] }),
  component: Builder,
});
