'use client';

// packages/web/app/dashboard/protocolos/page.js
// Base de Protocolos - lista completa de tickets

import { useState } from 'react';
import { useTickets, useQueues, useTags } from '../../../hooks/useTickets';
import { Search, Loader2, ExternalLink } from 'lucide-react';

export default function ProtocolosPage() {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  const { data: tickets = [], isLoading } = useTickets();
  const { data: queues = [] } = useQueues();
  const { data: tags = [] } = useTags();

  // Filter tickets
  const filteredTickets = tickets.filter((t) => {
    const matchSearch =
      !search ||
      (t.protocol_code && t.protocol_code.toLowerCase().includes(search.toLowerCase())) ||
      (t.contactId && t.contactId.toLowerCase().includes(search.toLowerCase())) ||
      (t.tag && t.tag.toLowerCase().includes(search.toLowerCase()));
    const matchStatus = statusFilter === 'all' || t.status === statusFilter;
    return matchSearch && matchStatus;
  });

  const getStatusColor = (status) => {
    switch (status) {
      case 'TRIAGING':
        return 'bg-amber-500/10 text-amber-600 dark:text-amber-400';
      case 'WAITING':
        return 'bg-blue-500/10 text-blue-600 dark:text-blue-400';
      case 'IN_PROGRESS':
        return 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400';
      case 'RESOLVED':
        return 'bg-indigo-500/10 text-indigo-600 dark:text-indigo-400';
      case 'CLOSED':
        return 'bg-slate-500/10 text-slate-600 dark:text-slate-400';
      default:
        return 'bg-slate-500/10 text-slate-600 dark:text-slate-400';
    }
  };

  const getStatusLabel = (status) => {
    switch (status) {
      case 'TRIAGING':
        return 'Triagem';
      case 'WAITING':
        return 'Aguardando';
      case 'IN_PROGRESS':
        return 'Em Atendimento';
      case 'RESOLVED':
        return 'Resolvido';
      case 'CLOSED':
        return 'Fechado';
      default:
        return status;
    }
  };

  return (
    <section className="h-full overflow-y-auto p-4 md:p-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            Base de Protocolos
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Audição completa de atendimentos, filas e etiquetas.
          </p>
        </div>
        <div className="flex gap-2">
          <input
            type="text"
            placeholder="Filtrar protocolo, cliente ou etiqueta..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="text-xs px-3 py-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 w-full sm:w-64 focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
          />
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="text-xs px-3 py-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
          >
            <option value="all">Todos status</option>
            <option value="TRIAGING">Triagem</option>
            <option value="WAITING">Aguardando</option>
            <option value="IN_PROGRESS">Em Atendimento</option>
            <option value="RESOLVED">Resolvido</option>
            <option value="CLOSED">Fechado</option>
          </select>
        </div>
      </div>

      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 dark:bg-slate-950/60 border-b border-slate-200 dark:border-slate-800 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-4 py-3">Protocolo</th>
                <th className="px-4 py-3">Cliente</th>
                <th className="px-4 py-3">Fila</th>
                <th className="px-4 py-3">Etiqueta</th>
                <th className="px-4 py-3">Fonte</th>
                <th className="px-4 py-3">Canal</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Aberto em</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {isLoading ? (
                <tr>
                  <td colSpan={8} className="px-4 py-8 text-center">
                    <Loader2 className="w-4 h-4 text-indigo-500 animate-spin mx-auto" />
                  </td>
                </tr>
              ) : filteredTickets.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-8 text-center text-slate-400">
                    Nenhum protocolo encontrado.
                  </td>
                </tr>
              ) : (
                filteredTickets.map((ticket) => (
                  <tr key={ticket.protocol_code} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                    <td className="px-4 py-3 font-medium">#{ticket.protocol_code}</td>
                    <td className="px-4 py-3">{ticket.contactId || 'N/A'}</td>
                    <td className="px-4 py-3 text-indigo-600 dark:text-indigo-400">
                      {ticket.queue?.name || '-'}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                          ticket.tagSource === 'IA'
                            ? 'bg-indigo-500/10 text-indigo-600 dark:text-indigo-400'
                            : 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                        }`}
                      >
                        {ticket.tag || 'Sem etiqueta'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-[10px] font-semibold text-slate-500">
                      {ticket.tagSource || 'N/A'}
                    </td>
                    <td className="px-4 py-3">
                      {ticket.channelMode === 'audio' ? '🎤' : '💬'}{' '}
                      {ticket.channelMode === 'audio' ? 'Áudio' : 'Texto'}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${getStatusColor(
                          ticket.status
                        )}`}
                      >
                        {getStatusLabel(ticket.status)}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right text-[10px] text-slate-500">
                      {ticket.openedAt
                        ? new Date(ticket.openedAt).toLocaleDateString('pt-BR', {
                            day: '2-digit',
                            month: '2-digit',
                            year: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit',
                          })
                        : '-'}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
          <p className="text-[10px] font-bold uppercase text-slate-400 mb-1">Total</p>
          <p className="text-2xl font-bold text-slate-900 dark:text-white">{tickets.length}</p>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
          <p className="text-[10px] font-bold uppercase text-slate-400 mb-1">Triagem</p>
          <p className="text-2xl font-bold text-amber-500">
            {tickets.filter((t) => t.status === 'TRIAGING').length}
          </p>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
          <p className="text-[10px] font-bold uppercase text-slate-400 mb-1">Em Atendimento</p>
          <p className="text-2xl font-bold text-emerald-500">
            {tickets.filter((t) => t.status === 'IN_PROGRESS').length}
          </p>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
          <p className="text-[10px] font-bold uppercase text-slate-400 mb-1">Fechados</p>
          <p className="text-2xl font-bold text-slate-500">
            {tickets.filter((t) => t.status === 'CLOSED').length}
          </p>
        </div>
      </div>
    </section>
  );
}