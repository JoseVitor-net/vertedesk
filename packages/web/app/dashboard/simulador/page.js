'use client';

// packages/web/app/dashboard/simulador/page.js
// Simulador de Triagem IA

import { useState } from 'react';
import Link from 'next/link';
import { Sparkles, MessageSquareText, Mic, Loader2 } from 'lucide-react';

export default function SimuladorPage() {
  const [mode, setMode] = useState('text');
  const [clientName, setClientName] = useState('Lucas Ferreira');
  const [message, setMessage] = useState('');
  const [processing, setProcessing] = useState(false);
  const [result, setResult] = useState(null);

  const handleSimulate = async () => {
    if (!message.trim()) return;

    setProcessing(true);
    setResult(null);

    try {
      // Abre um ticket REAL no banco (protocolo, fila e etiqueta saem da triagem IA)
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001'}/api/simulate`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('vdesk_token')}`,
        },
        body: JSON.stringify({
          message: message.trim(),
          mode,
          clientName,
        }),
      });

      if (!response.ok) {
        const body = await response.json().catch(() => ({}));
        throw new Error(body.error || `A API respondeu com status ${response.status}`);
      }

      const data = await response.json();
      setResult({
        success: true,
        protocol: data.protocol,
        tag: data.tag || 'Dúvida Geral',
        queue: data.queue || 'Sem fila',
        summary: data.summary || 'Mensagem recebida e classificada pela triagem.',
      });
    } catch (error) {
      // Sem fallback fingido: se não gravou, o usuário precisa saber
      setResult({
        success: false,
        error:
          error.message ||
          'Não foi possível falar com a API (localhost:3001). Confira se ela está rodando.',
      });
    } finally {
      setProcessing(false);
    }
  };

  const quickScenarios = [
    { mode: 'text', label: 'Reconhecimento de firma', text: 'Oi, quero fazer reconhecimento de firma do recibo do meu carro.' },
    { mode: 'text', label: 'Ata notarial pra empresa', text: 'Preciso de uma ata notarial pra minha empresa provar conversas no WhatsApp.' },
    { mode: 'audio', label: 'Áudio: certidão de nascimento', text: 'oi moço meu menino vai entra na escola e perdi o papel q ele nasceu como faz pra tira outro' },
    { mode: 'text', label: 'Status do pedido', text: 'Olá, comprei um tênis ontem e quero saber o status do pedido.' },
    { mode: 'audio', label: 'Áudio: internet sem sinal', text: 'oi a luz vermelha do modem ta piscando e ficamo sem internet aqui' },
  ];

  return (
    <section className="h-full overflow-y-auto p-4 md:p-6">
      <div className="max-w-3xl mx-auto space-y-5">
        <div>
          <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-indigo-500" /> Simulador de Triagem IA
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Regra espelhada ativa: <strong>Texto → Texto</strong> | <strong>Áudio → Áudio</strong>. A IA
            gera protocolo, define a fila e envia direto para o Atendimento.
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4">
          {/* Mode selector */}
          <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
            <button
              onClick={() => setMode('text')}
              className={`py-2 rounded-lg text-xs font-semibold flex items-center justify-center gap-2 transition ${
                mode === 'text'
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
              }`}
            >
              <MessageSquareText className="w-3.5 h-3.5" /> Mensagem de Texto
            </button>
            <button
              onClick={() => setMode('audio')}
              className={`py-2 rounded-lg text-xs font-semibold flex items-center justify-center gap-2 transition ${
                mode === 'audio'
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
              }`}
            >
              <Mic className="w-3.5 h-3.5" /> Mensagem de Áudio
            </button>
          </div>

          {/* Quick scenarios */}
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-2">
              Cenários rápidos
            </p>
            <div className="flex flex-wrap gap-2">
              {quickScenarios.map((scenario, idx) => (
                <button
                  key={idx}
                  onClick={() => {
                    setMode(scenario.mode);
                    setMessage(scenario.text);
                  }}
                  className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:border-indigo-500 text-xs font-medium transition flex items-center gap-1.5"
                >
                  <span>{scenario.mode === 'audio' ? '🎤' : '💬'}</span> {scenario.label}
                </button>
              ))}
            </div>
          </div>

          {/* Form */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                Nome do Cliente
              </label>
              <input
                type="text"
                value={clientName}
                onChange={(e) => setClientName(e.target.value)}
                className="w-full px-3 py-2 rounded-lg text-xs bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                {mode === 'audio' ? 'Transcrição do áudio recebido' : 'Conteúdo da mensagem de texto'}
              </label>
              <textarea
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                rows={2}
                placeholder="Ex: oi preciso reconhecer firma de um documento..."
                className="w-full px-3 py-2 rounded-lg text-xs bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 resize-none"
              />
            </div>
          </div>

          <button
            onClick={handleSimulate}
            disabled={processing || !message.trim()}
            className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold flex items-center justify-center gap-2 transition shadow-sm disabled:opacity-50"
          >
            {processing ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" /> Processando...
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" /> Processar com IA e Abrir Ticket na Fila
              </>
            )}
          </button>
        </div>

        {/* Result */}
        {result && !result.success && (
          <div className="bg-red-50 dark:bg-red-950/20 border border-red-200 dark:border-red-800 rounded-2xl p-5 space-y-2">
            <h3 className="text-sm font-bold text-red-700 dark:text-red-300">
              ❌ Não foi possível abrir o ticket
            </h3>
            <p className="text-xs text-red-600 dark:text-red-400">{result.error}</p>
          </div>
        )}

        {result && result.success && (
          <div className="bg-emerald-50 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-800 rounded-2xl p-5 space-y-3">
            <h3 className="text-sm font-bold text-emerald-700 dark:text-emerald-300 flex items-center gap-2">
              ✅ Ticket Criado com Sucesso
            </h3>
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div>
                <p className="text-emerald-600 dark:text-emerald-400 font-semibold">Protocolo</p>
                <p className="text-slate-900 dark:text-white font-bold">#{result.protocol}</p>
              </div>
              <div>
                <p className="text-emerald-600 dark:text-emerald-400 font-semibold">Fila</p>
                <p className="text-slate-900 dark:text-white font-bold">{result.queue}</p>
              </div>
              <div>
                <p className="text-emerald-600 dark:text-emerald-400 font-semibold">Etiqueta</p>
                <p className="text-slate-900 dark:text-white font-bold">{result.tag}</p>
              </div>
              <div>
                <p className="text-emerald-600 dark:text-emerald-400 font-semibold">Fonte</p>
                <p className="text-slate-900 dark:text-white font-bold">IA (Sugerida)</p>
              </div>
            </div>
            <div>
              <p className="text-emerald-600 dark:text-emerald-400 font-semibold text-xs mb-1">
                Resumo
              </p>
              <p className="text-xs text-slate-700 dark:text-slate-200">{result.summary}</p>
            </div>
            <Link
              href="/dashboard/atendimento"
              className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 dark:text-emerald-300 hover:underline"
            >
              Abrir na fila de atendimento →
            </Link>
          </div>
        )}
      </div>
    </section>
  );
}