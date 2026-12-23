'use client';

// packages/web/app/login/page.js
// Login do Vértice Desk - layout corporativo em duas colunas

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '../../hooks/useAuth';
import {
  LogIn,
  Loader2,
  ShieldCheck,
  Layers,
  Headset,
  Building2,
  Store,
  Wifi,
  Zap,
} from 'lucide-react';

export default function LoginPage() {
  const router = useRouter();
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await login(email, password);
      router.push('/dashboard');
    } catch (err) {
      setError(err.response?.data?.error || 'Erro ao fazer login');
    } finally {
      setLoading(false);
    }
  };

  const handleQuickLogin = async (quickEmail) => {
    setError('');
    setLoading(true);
    setEmail(quickEmail);
    setPassword('senha123');
    try {
      await login(quickEmail, 'senha123');
      router.push('/dashboard');
    } catch (err) {
      setError(err.response?.data?.error || 'Erro ao fazer login');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 flex">
      {/* Painel de marca */}
      <div className="hidden lg:flex w-[45%] xl:w-[40%] shrink-0 relative flex-col justify-between p-10 bg-gradient-to-br from-indigo-950 via-slate-950 to-slate-950 border-r border-slate-800/60 overflow-hidden">
        <div className="absolute -top-24 -left-24 w-80 h-80 rounded-full bg-indigo-600/20 blur-3xl" />
        <div className="absolute bottom-0 right-0 w-72 h-72 rounded-full bg-emerald-500/10 blur-3xl" />

        <div className="relative flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-500 to-emerald-500 flex items-center justify-center text-white shadow-lg shadow-indigo-500/20">
            <svg viewBox="0 0 24 24" className="w-5 h-5 fill-none stroke-current" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M4 6l8 12 8-12" />
            </svg>
          </div>
          <div>
            <p className="text-base font-bold text-white tracking-tight">
              Vértice <span className="text-indigo-400">Desk</span>
            </p>
            <p className="text-[10px] text-slate-500 font-medium">Enterprise Omnichannel</p>
          </div>
        </div>

        <div className="relative space-y-6">
          <h1 className="text-2xl xl:text-3xl font-bold text-white leading-tight">
            Atendimento WhatsApp<br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 to-emerald-400">
              com triagem por IA
            </span>
          </h1>
          <p className="text-sm text-slate-400 leading-relaxed max-w-sm">
            Multi-tenant, protocolos auditáveis, filas por setor e espelhamento de áudio
            em uma plataforma só.
          </p>
          <div className="space-y-3">
            {[
              { icon: ShieldCheck, label: 'RBAC em 4 níveis e auditoria imutável' },
              { icon: Layers, label: 'Multi-tenant: cartório, loja, provedor' },
              { icon: Headset, label: 'Filas por setor com triagem automática' },
            ].map((f) => (
              <div key={f.label} className="flex items-center gap-2.5 text-xs text-slate-300">
                <div className="w-7 h-7 rounded-lg bg-white/5 border border-white/10 flex items-center justify-center shrink-0">
                  <f.icon className="w-3.5 h-3.5 text-indigo-400" />
                </div>
                {f.label}
              </div>
            ))}
          </div>
        </div>

        <p className="relative text-[10px] text-slate-600">
          Vértice Desk v0.1.0 · Multi-tenant SaaS · Evolution API + Baileys
        </p>
      </div>

      {/* Formulário */}
      <div className="flex-1 flex items-center justify-center p-4 sm:p-8">
        <div className="w-full max-w-md">
          {/* Logo no mobile */}
          <div className="lg:hidden text-center mb-8">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-indigo-500 to-emerald-500 flex items-center justify-center mx-auto mb-3 shadow-lg shadow-indigo-500/20">
              <svg viewBox="0 0 24 24" className="w-7 h-7 fill-none stroke-white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M4 6l8 12 8-12" />
              </svg>
            </div>
            <h1 className="text-xl font-bold text-white">
              Vértice <span className="text-indigo-400">Desk</span>
            </h1>
            <p className="text-xs text-slate-400 mt-1">Plataforma de Atendimento WhatsApp</p>
          </div>

          <div className="bg-slate-900 rounded-2xl border border-slate-800 p-6 shadow-2xl shadow-black/40">
            <div className="mb-5">
              <h2 className="text-lg font-bold text-white">Entrar</h2>
              <p className="text-[11px] text-slate-500 mt-0.5">Acesse com sua conta corporativa.</p>
            </div>

            {error && (
              <div className="mb-4 p-3 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 text-xs">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-3.5">
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                  E-mail
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  className="w-full px-3 py-2.5 rounded-lg bg-slate-800/70 border border-slate-700 text-white text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500 transition"
                  placeholder="seu@email.com"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                  Senha
                </label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  className="w-full px-3 py-2.5 rounded-lg bg-slate-800/70 border border-slate-700 text-white text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500 transition"
                  placeholder="••••••••"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-semibold flex items-center justify-center gap-2 transition disabled:opacity-50 disabled:cursor-not-allowed shadow-lg shadow-indigo-600/20"
              >
                {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <LogIn className="w-4 h-4" />}
                {loading ? 'Entrando...' : 'Entrar'}
              </button>
            </form>

            {/* Acesso rápido demo */}
            <div className="mt-6 pt-5 border-t border-slate-800">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 text-center mb-3">
                Acesso rápido (demo) · senha123
              </p>
              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={() => handleQuickLogin('gestor@cartorio.com')}
                  disabled={loading}
                  className="py-2 px-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-white text-[11px] font-medium transition disabled:opacity-50 flex items-center justify-center gap-1.5"
                >
                  <Building2 className="w-3.5 h-3.5 text-indigo-400" /> Cartório
                </button>
                <button
                  onClick={() => handleQuickLogin('gestor@loja.com')}
                  disabled={loading}
                  className="py-2 px-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-white text-[11px] font-medium transition disabled:opacity-50 flex items-center justify-center gap-1.5"
                >
                  <Store className="w-3.5 h-3.5 text-emerald-400" /> Loja
                </button>
                <button
                  onClick={() => handleQuickLogin('gestor@provedor.com')}
                  disabled={loading}
                  className="py-2 px-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-white text-[11px] font-medium transition disabled:opacity-50 flex items-center justify-center gap-1.5"
                >
                  <Wifi className="w-3.5 h-3.5 text-cyan-400" /> Provedor
                </button>
                <button
                  onClick={() => handleQuickLogin('admin@vertedesk.com')}
                  disabled={loading}
                  className="py-2 px-2 rounded-lg bg-indigo-600/20 hover:bg-indigo-600/30 text-indigo-300 text-[11px] font-medium transition border border-indigo-500/20 disabled:opacity-50 flex items-center justify-center gap-1.5"
                >
                  <Zap className="w-3.5 h-3.5" /> Super Admin
                </button>
              </div>
            </div>
          </div>

          <p className="text-center text-[10px] text-slate-600 mt-5">
            Vértice Desk v0.1.0 · Multi-tenant SaaS
          </p>
        </div>
      </div>
    </div>
  );
}
