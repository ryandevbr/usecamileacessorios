import { useEffect, useRef, type ReactNode } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Upload, Check } from 'lucide-react';
import { type Store } from '@/services/panelApi';
export async function copyText(text: string) {
  try { await navigator.clipboard.writeText(text); toast.success('Copiado!'); } catch { toast.error('Não foi possível copiar. Verifique a permissão do navegador.'); }
}
export function Field({ label, children, hint }: { label: string; children: ReactNode; hint?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => { const input = ref.current?.querySelector('input, textarea, select'); if (input && !input.hasAttribute('aria-label')) input.setAttribute('aria-label', label); }, [label]);
  return <div className="field" ref={ref}><span className="field-label">{label}</span>{children}{hint && <span className="field-hint">{hint}</span>}</div>;
}
export function Logo({ store, small = false }: { store: Pick<Store, 'name' | 'logo' | 'color' | 'circular'>; small?: boolean }) {
  return <span className={`store-logo theme-${store.color} ${small ? 'logo-small' : ''} ${store.circular ? 'circular' : ''}`}>{store.logo ? <img src={store.logo} alt={`Logo ${store.name}`} /> : <span>{store.name.split(' ').map(s => s[0]).slice(0, 2).join('')}</span>}</span>;
}
export function UploadControl({ label, onUpload }: { label: string; onUpload: (url: string) => void }) {
  const ref = useRef<HTMLInputElement>(null);
  return <><input ref={ref} hidden type="file" accept="image/*" aria-label={label} onChange={e => { const file = e.target.files?.[0]; if (!file) return; if (file.size > 10 * 1024 * 1024) { toast.error('Escolha uma imagem de até 10 MB.'); return; } const reader = new FileReader(); reader.onload = () => { if (typeof reader.result === 'string') onUpload(reader.result); }; reader.readAsDataURL(file); }} /><Button variant="outline" size="sm" onClick={() => ref.current?.click()}><Upload />{label}</Button></>;
}
export function Status({ children }: { children: ReactNode }) { return <span className="status-pill"><span className="status-dot" />{children}</span>; }
export function SectionHeading({ number, title, subtitle }: { number: string; title: string; subtitle?: string }) { return <div className="section-heading"><span className="section-number">{number}</span><div><h2>{title}</h2>{subtitle && <p>{subtitle}</p>}</div></div>; }
export function CheckBadge({ active }: { active: boolean }) { return <span className={`selection-label ${active ? 'selected' : ''}`}>{active ? <Check size={12} /> : <span className="empty-square" />}{active ? 'Selecionada' : 'Ignorar'}</span>; }
