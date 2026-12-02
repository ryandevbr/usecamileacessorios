import { createContext, useContext, useState, type ReactNode } from 'react';
import { initialStore, initialStores, type Store } from '@/services/panelApi';
const PanelContext = createContext<{
  draft: Store; setDraft: React.Dispatch<React.SetStateAction<Store>>;
  stores: Store[]; setStores: React.Dispatch<React.SetStateAction<Store[]>>;
  cookieActive: boolean; setCookieActive: (active: boolean) => void;
} | null>(null);
export function PanelProvider({ children }: { children: ReactNode }) {
  const [draft, setDraft] = useState(initialStore);
  const [stores, setStores] = useState(initialStores);
  const [cookieActive, setCookieActive] = useState(true);
  return <PanelContext.Provider value={{ draft, setDraft, stores, setStores, cookieActive, setCookieActive }}>{children}</PanelContext.Provider>;
}
export function usePanel() {
  const context = useContext(PanelContext);
  if (!context) throw new Error('PanelProvider ausente');
  return context;
}
