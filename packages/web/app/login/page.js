'use client';

// packages/web/app/login/page.js
// Página de login do Vértice Desk

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '../../hooks/useAuth';
import { LogIn, Loader2 } from 'lucide-react';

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
    <div className="min-h-screen bg-slate-950 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        {/* Logo */}
        <div className="text-center mb-8">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-indigo-500 to-emerald-500 flex items-center justify-center mx-auto mb-4 shadow-lg">
            <svg viewBox="0 0 24 24" className="w-8 h-8 fill-none stroke-white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M4 6l8 12 8-12" />
            </svg>
          </div>
          <h1 className="text-2xl font-bold text-white">
            Vértice <span className="text-indigo-400">Desk</span>
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Plataforma de Atendimento WhatsApp
          </p>
        </div>

        {/* Login Card */}
        <div className="bg-slate-900 rounded-2xl border border-slate-800 p-6 shadow-xl">
          <h2 className="text-lg font-semibold text-white mb-4">Entrar</h2>

          {error && (
            <div className="mb-4 p-3 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 text-sm">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1.5">
                E-mail
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="w-full px-3 py-2.5 rounded-lg bg-slate-800 border border-slate-700 text-white text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500 transition"
                placeholder="seu@email.com"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1.5">
                Senha
              </label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                className="w-full px-3 py-2.5 rounded-lg bg-slate-800 border border-slate-700 text-white text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500 transition"
                placeholder="••••••••"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-semibold flex items-center justify-center gap-2 transition disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <LogIn className="w-4 h-4" />
              )}
              {loading ? 'Entrando...' : 'Entrar'}
            </button>
          </form>

          {/* Quick Login - apenas para demonstração */}
          <div className="mt-6 pt-6 border-t border-slate-800">
            <p className="text-[11px] text-slate-500 text-center mb-3">
              Acesso rápido (demonstração) - senha: senha123
            </p>
            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => handleQuickLogin('gestor@cartorio.com')}
                disabled={loading}
                className="py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-white text-xs font-medium transition disabled:opacity-50"
              >
                📁 Cartório
              </button>
              <button
                onClick={() => handleQuickLogin('gestor@loja.com')}
                disabled={loading}
                className="py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-white text-xs font-medium transition disabled:opacity-50"
              >
                🛍️ Loja
              </button>
              <button
                onClick={() => handleQuickLogin('gestor@provedor.com')}
                disabled={loading}
                className="py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-white text-xs font-medium transition disabled:opacity-50"
              >
                🌐 Provedor
              </button>
              <button
                onClick={() => handleQuickLogin('admin@vertedesk.com')}
                disabled={loading}
                className="py-2 rounded-lg bg-indigo-600/20 hover:bg-indigo-600/30 text-indigo-300 text-xs font-medium transition border border-indigo-500/20 disabled:opacity-50"
              >
                ⚡ Super Admin
              </button>
            </div>
          </div>
        </div>

        {/* Footer */}
        <p className="text-center text-[11px] text-slate-600 mt-6">
          Vértice Desk v0.1.0 • Multi-tenant SaaS
        </p>
      </div>
    </div>
  );
}