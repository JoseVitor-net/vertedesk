'use client';

// packages/web/app/dashboard/layout.js
// Layout do dashboard com sidebar e header

import { useState, useEffect } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { useAuth, useRole } from '../../hooks/useAuth';
import { logout } from '../../lib/api';
import {
  MessageSquareText,
  Sparkles,
  Table2,
  BarChart3,
  Blocks,
  Building2,
  Shield,
  Sun,
  Moon,
  PanelLeftOpen,
  PanelLeftClose,
  LogOut,
  Loader2,
} from 'lucide-react';

export default function DashboardLayout({ children }) {
  const router = useRouter();
  const pathname = usePathname();
  const { user, loading } = useAuth();
  const { isGestor, isSupervisor } = useRole();
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(true);
  const [isDarkMode, setIsDarkMode] = useState(true);

  // Redireciona para login se não autenticado
  useEffect(() => {
    if (!loading && !user) {
      router.push('/login');
    }
  }, [loading, user, router]);

  // Toggle tema
  useEffect(() => {
    if (isDarkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [isDarkMode]);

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

  // Itens de navegação baseados no role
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
      label: 'Relatórios',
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

  return (
    <div className="h-screen flex bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100 antialiased">
      {/* Sidebar */}
      <aside
        className={`${
          isSidebarCollapsed ? 'w-[62px]' : 'w-56'
        } shrink-0 bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 flex flex-col justify-between transition-all duration-200 z-30`}
      >
        <div>
          {/* Brand */}
          <div className="h-14 px-3 flex items-center justify-between border-b border-slate-200 dark:border-slate-800">
            <div className="flex items-center gap-2.5 overflow-hidden">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-indigo-500 to-emerald-500 flex items-center justify-center text-white shrink-0 shadow-sm">
                <svg viewBox="0 0 24 24" className="w-4 h-4 fill-none stroke-current" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M4 6l8 12 8-12" />
                </svg>
              </div>
              {!isSidebarCollapsed && (
                <span className="text-sm font-bold tracking-tight whitespace-nowrap">
                  Vértice <span className="text-indigo-500 dark:text-indigo-400">Desk</span>
                </span>
              )}
            </div>
          </div>

          {/* Navigation */}
          <nav className="p-2 space-y-1">
            {navItems.map((item) => {
              const isActive = pathname.startsWith(item.view);
              return (
                <button
                  key={item.view}
                  onClick={() => router.push(item.view)}
                  className={`w-full h-10 px-3 rounded-lg flex items-center gap-3 text-xs font-medium transition ${
                    isActive
                      ? 'bg-indigo-50 dark:bg-indigo-500/15 text-indigo-600 dark:text-indigo-300'
                      : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                  title={item.label}
                >
                  <item.icon className="w-[18px] h-[18px] shrink-0" />
                  {!isSidebarCollapsed && (
                    <span className="whitespace-nowrap">{item.label}</span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Bottom - User info + Collapse + Logout */}
        <div className="p-2 border-t border-slate-200 dark:border-slate-800 space-y-1">
          {/* User info */}
          {!isSidebarCollapsed && (
            <div className="px-3 py-2">
              <p className="text-xs font-semibold text-slate-800 dark:text-slate-200 truncate">
                {user.name}
              </p>
              <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                {user.role === 'super_admin' ? 'Super Admin' :
                 user.role === 'gestor' ? 'Gestor' :
                 user.role === 'supervisor' ? 'Supervisor' : 'Atendente'}
              </p>
            </div>
          )}

          {/* Collapse toggle */}
          <button
            onClick={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
            title="Expandir / Recolher menu"
            className="w-full h-9 px-3 rounded-lg flex items-center gap-3 text-xs font-medium text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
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

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Header */}
        <header className="h-14 shrink-0 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 px-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <h1 className="text-sm font-bold text-slate-900 dark:text-white truncate">
              {pathname.includes('/atendimento') && 'Atendimento'}
              {pathname.includes('/simulador') && 'Simulador IA'}
              {pathname.includes('/protocolos') && 'Base de Protocolos'}
              {pathname.includes('/relatorios') && 'Relatórios'}
              {pathname.includes('/modulos') && 'Módulos'}
            </h1>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {/* Tenant info */}
            {user.tenantId && (
              <div className="flex items-center gap-1.5 bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1.5">
                <Building2 className="w-3.5 h-3.5 text-indigo-500 dark:text-indigo-400 hidden sm:block" />
                <span className="text-xs font-semibold text-slate-800 dark:text-slate-100">
                  {user.tenantName || 'Tenant'}
                </span>
              </div>
            )}

            {/* Theme Toggle */}
            <button
              onClick={() => setIsDarkMode(!isDarkMode)}
              title="Alternar Tema"
              className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
            >
              {isDarkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 min-h-0 overflow-hidden relative">{children}</main>
      </div>
    </div>
  );
}