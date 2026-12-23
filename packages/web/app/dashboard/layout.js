'use client';

// packages/web/app/dashboard/layout.js
// Layout do dashboard: sidebar corporativa + topbar (redesign Vértice Desk)

import { useState, useEffect } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { useAuth } from '../../hooks/useAuth';
import { logout } from '../../lib/api';
import {
  MessageSquareText,
  Sparkles,
  Table2,
  BarChart3,
  Blocks,
  Building2,
  ShieldCheck,
  Sun,
  Moon,
  PanelLeftOpen,
  PanelLeftClose,
  LogOut,
  Loader2,
  Menu,
  X,
  Wifi,
} from 'lucide-react';

const ROLE_LABELS = {
  super_admin: 'Super Admin',
  gestor: 'Gestor',
  supervisor: 'Supervisor',
  atendente: 'Atendente',
};

const PAGE_TITLES = {
  '/dashboard/atendimento': { title: 'Atendimento', desc: 'Fila de chamados, conversa e dados do ticket' },
  '/dashboard/simulador': { title: 'Simulador IA', desc: 'Simule uma entrada do WhatsApp e veja a triagem' },
  '/dashboard/protocolos': { title: 'Base de Protocolos', desc: 'Consulta e auditoria dos atendimentos' },
  '/dashboard/relatorios': { title: 'Relatórios & SLA', desc: 'Indicadores operacionais da empresa' },
  '/dashboard/modulos': { title: 'Módulos', desc: 'Recursos habilitados por empresa' },
};

export default function DashboardLayout({ children }) {
  const router = useRouter();
  const pathname = usePathname();
  const { user, loading } = useAuth();

  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [isDarkMode, setIsDarkMode] = useState(true);

  // Redireciona para login se não autenticado
  useEffect(() => {
    if (!loading && !user) {
      router.push('/login');
    }
  }, [loading, user, router]);

  // Tema persistido
  useEffect(() => {
    const stored = typeof window !== 'undefined' ? localStorage.getItem('vdesk_theme') : null;
    if (stored === 'light') setIsDarkMode(false);
  }, []);

  useEffect(() => {
    if (isDarkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
    if (typeof window !== 'undefined') {
      localStorage.setItem('vdesk_theme', isDarkMode ? 'dark' : 'light');
    }
  }, [isDarkMode]);

  // Fecha a sidebar mobile ao trocar de página
  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center">
        <Loader2 className="w-6 h-6 text-indigo-500 animate-spin" />
      </div>
    );
  }

  if (!user) {
    return null;
  }

  const navItems = [
    {
      view: '/dashboard/atendimento',
      icon: MessageSquareText,
      label: 'Atendimento',
      roles: ['super_admin', 'gestor', 'supervisor', 'atendente'],
    },
    {
      view: '/dashboard/simulador',
      icon: Sparkles,
      label: 'Simulador IA',
      roles: ['super_admin', 'gestor', 'supervisor', 'atendente'],
    },
    {
      view: '/dashboard/protocolos',
      icon: Table2,
      label: 'Base de Protocolos',
      roles: ['super_admin', 'gestor', 'supervisor'],
    },
    {
      view: '/dashboard/relatorios',
      icon: BarChart3,
      label: 'Relatórios & SLA',
      roles: ['super_admin', 'gestor'],
    },
    {
      view: '/dashboard/modulos',
      icon: Blocks,
      label: 'Módulos',
      roles: ['super_admin', 'gestor'],
    },
  ].filter((item) => item.roles.includes(user.role));

  const handleLogout = () => {
    logout();
    router.push('/login');
  };

  const activePage = Object.entries(PAGE_TITLES).find(([path]) => pathname.startsWith(path));
  const pageTitle = activePage ? activePage[1].title : 'Dashboard';
  const pageDesc = activePage ? activePage[1].desc : '';

  return (
    <div className="h-screen flex bg-slate-100 text-slate-900 dark:bg-slate-950 dark:text-slate-100 antialiased">
      {/* Overlay mobile */}
      {mobileOpen && (
        <div
          className="fixed inset-0 bg-slate-950/60 backdrop-blur-[1px] z-40 md:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`${
          isSidebarCollapsed ? 'md:w-[64px]' : 'md:w-60'
        } w-64 shrink-0 bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 flex flex-col justify-between transition-all duration-200 z-50
        fixed md:static inset-y-0 left-0 transform ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'
        }`}
      >
        <div className="flex flex-col min-h-0 flex-1">
          {/* Brand */}
          <div className="h-14 px-3 flex items-center justify-between border-b border-slate-200 dark:border-slate-800 shrink-0">
            <div className="flex items-center gap-2.5 overflow-hidden">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-indigo-500 to-emerald-500 flex items-center justify-center text-white shrink-0 shadow-sm shadow-indigo-500/20">
                <svg viewBox="0 0 24 24" className="w-4 h-4 fill-none stroke-current" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M4 6l8 12 8-12" />
                </svg>
              </div>
              {!isSidebarCollapsed && (
                <div className="min-w-0">
                  <div className="text-sm font-bold tracking-tight whitespace-nowrap">
                    Vértice <span className="text-indigo-500 dark:text-indigo-400">Desk</span>
                  </div>
                  <div className="text-[9px] font-medium text-slate-400 dark:text-slate-500 whitespace-nowrap">
                    Enterprise Omnichannel
                  </div>
                </div>
              )}
            </div>
            {/* Fechar no mobile */}
            <button
              onClick={() => setMobileOpen(false)}
              className="md:hidden p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Tenant + RBAC */}
          {!isSidebarCollapsed && (
            <div className="p-3 space-y-2 border-b border-slate-200 dark:border-slate-800">
              <div>
                <label className="block text-[9px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 mb-1">
                  Empresa / Tenant
                </label>
                <div className="flex items-center gap-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg px-2.5 py-1.5">
                  <Building2 className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
                  <span className="text-[11px] font-semibold truncate">
                    {user.tenantName || 'Todas as empresas'}
                  </span>
                </div>
              </div>
              <div>
                <label className="block text-[9px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 mb-1">
                  Perfil RBAC
                </label>
                <div className="flex items-center gap-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg px-2.5 py-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                  <span className="text-[11px] font-semibold truncate">
                    {ROLE_LABELS[user.role] || user.role}
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* Navigation */}
          <nav className="p-2 space-y-1 overflow-y-auto">
            {!isSidebarCollapsed && (
              <p className="px-3 pt-1 pb-2 text-[9px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                Navegação
              </p>
            )}
            {navItems.map((item) => {
              const isActive = pathname.startsWith(item.view);
              return (
                <button
                  key={item.view}
                  onClick={() => router.push(item.view)}
                  className={`w-full h-9 px-3 rounded-lg flex items-center gap-3 text-xs font-medium transition ${
                    isActive
                      ? 'bg-gradient-to-r from-indigo-600 to-indigo-500 text-white shadow-sm shadow-indigo-500/25'
                      : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                  title={item.label}
                >
                  <item.icon className="w-[17px] h-[17px] shrink-0" />
                  {!isSidebarCollapsed && <span className="whitespace-nowrap">{item.label}</span>}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Bottom */}
        <div className="p-2 border-t border-slate-200 dark:border-slate-800 space-y-1 shrink-0">
          {/* Status da conexão */}
          {!isSidebarCollapsed && (
            <div className="mx-1 mb-1 p-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
              <div className="flex items-center gap-2 text-[10px] font-semibold text-emerald-600 dark:text-emerald-400">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                WhatsApp Conectado
              </div>
              <div className="flex items-center gap-1 mt-1 text-[9px] text-slate-400 dark:text-slate-500">
                <Wifi className="w-3 h-3" /> Evolution API / Baileys
              </div>
            </div>
          )}

          {/* User info */}
          {!isSidebarCollapsed && (
            <div className="px-3 py-2">
              <p className="text-xs font-semibold truncate">{user.name}</p>
              <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                {ROLE_LABELS[user.role] || user.role}
              </p>
            </div>
          )}

          {/* Collapse (desktop) */}
          <button
            onClick={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
            title="Expandir / Recolher menu"
            className="hidden md:flex w-full h-9 px-3 rounded-lg items-center gap-3 text-xs font-medium text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
          >
            {isSidebarCollapsed ? (
              <PanelLeftOpen className="w-4 h-4 shrink-0" />
            ) : (
              <PanelLeftClose className="w-4 h-4 shrink-0" />
            )}
            {!isSidebarCollapsed && <span className="whitespace-nowrap">Recolher menu</span>}
          </button>

          {/* Logout */}
          <button
            onClick={handleLogout}
            title="Sair"
            className="w-full h-9 px-3 rounded-lg flex items-center gap-3 text-xs font-medium text-red-500 hover:bg-red-50 dark:hover:bg-red-500/10 transition"
          >
            <LogOut className="w-4 h-4 shrink-0" />
            {!isSidebarCollapsed && <span className="whitespace-nowrap">Sair</span>}
          </button>
        </div>
      </aside>

      {/* Main */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Topbar */}
        <header className="h-14 shrink-0 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 px-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              onClick={() => setMobileOpen(true)}
              className="md:hidden p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <Menu className="w-4 h-4" />
            </button>
            <div className="min-w-0">
              <h1 className="text-sm font-bold truncate">{pageTitle}</h1>
              {pageDesc && (
                <p className="text-[10px] text-slate-400 dark:text-slate-500 truncate hidden sm:block">
                  {pageDesc}
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {user.tenantId && (
              <div className="hidden sm:flex items-center gap-1.5 bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1.5">
                <Building2 className="w-3.5 h-3.5 text-indigo-500" />
                <span className="text-[11px] font-semibold">{user.tenantName || 'Tenant'}</span>
              </div>
            )}

            <button
              onClick={() => setIsDarkMode(!isDarkMode)}
              title="Alternar tema"
              className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
            >
              {isDarkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>
        </header>

        <main className="flex-1 min-h-0 overflow-hidden relative">{children}</main>
      </div>
    </div>
  );
}
