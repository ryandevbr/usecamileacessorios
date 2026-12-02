import { useState, type ReactNode } from 'react';
import { Link, useRouterState } from '@tanstack/react-router';
import { Store, Plus, Settings2, PanelLeftClose, PanelLeftOpen, ChevronDown, ChevronRight, ChevronsUpDown, Zap, CircleHelp, FlaskConical, Command } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { usePanel } from './panel-context';
import { Status } from './shared';
import { toast } from 'sonner';
const nav = [{ to: '/' as const, label: 'Criar nova loja', icon: Plus }, { to: '/lojas' as const, label: 'Lojas criadas', icon: Store }, { to: '/configuracoes' as const, label: 'Configurações', icon: Settings2 }];
export function PanelShell({ children }: { children: ReactNode }) {
  const [collapsed, setCollapsed] = useState(false);
  const pathname = useRouterState({ select: s => s.location.pathname });
  const { stores } = usePanel();
  const current = nav.find(n => n.to === pathname)?.label ?? 'Vitrine Studio';
  return <div className="app-shell">
    <aside className={`sidebar ${collapsed ? 'collapsed' : ''}`}>
      <Link to="/" className="brand" aria-label="Vitrine Studio"><span className="brand-mark"><Zap fill="currentColor" /></span>{!collapsed && <span>vitrine<span className="text-muted-foreground"> studio</span></span>}</Link>
      <div className="workspace"><span className="workspace-icon">VS</span>{!collapsed && <><div><strong>Meu workspace</strong><small>Plano Studio</small></div><ChevronsUpDown className="ml-auto size-3 text-muted-foreground" /></>}</div>
      {!collapsed && <div className="nav-label">Workspace</div>}
      <nav className="side-nav">{nav.map(n => <Link key={n.to} to={n.to} className={pathname === n.to ? 'active' : ''} title={collapsed ? n.label : undefined}><n.icon />{!collapsed && <><span>{n.label}</span>{n.to === '/lojas' && <span className="nav-count">{stores.length}</span>}</>}</Link>)}</nav>
      <div className="sidebar-bottom">{!collapsed && <div className="demo-note"><FlaskConical />Ambiente de demonstração</div>}<div className="user-row"><span className="avatar">LC</span>{!collapsed && <><div><strong>Lucas</strong><small>Administrador</small></div><ChevronDown className="ml-auto size-3 text-muted-foreground" /></>}</div></div>
    </aside>
    <div className={`shell-main ${collapsed ? 'is-collapsed' : ''}`}>
      <header className="topbar"><div className="breadcrumb"><Button variant="ghost" size="icon" className="collapse-toggle" aria-label={collapsed ? 'Expandir menu' : 'Recolher menu'} title={collapsed ? 'Expandir menu' : 'Recolher menu'} onClick={() => setCollapsed(!collapsed)}>{collapsed ? <PanelLeftOpen /> : <PanelLeftClose />}</Button><span>Workspace</span><ChevronRight /><strong>{current}</strong></div><div className="topbar-right"><span className="demo-tag">Modo demonstração</span><Status>Sistema operacional</Status><Button variant="ghost" size="icon" title="Sobre a demonstração" aria-label="Sobre a demonstração" className="help-button" onClick={() => toast.info('Dados simulados. Nenhum serviço externo está conectado; alterações valem durante esta sessão.')}><CircleHelp /></Button></div></header>
      {children}
    </div>
    <nav className="mobile-nav" aria-label="Navegação principal">{nav.map(n => <Link key={n.to} to={n.to} className={pathname === n.to ? 'active' : ''}><n.icon /><span>{n.label}</span></Link>)}</nav>
  </div>;
}
