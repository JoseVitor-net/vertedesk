'use client';

// packages/web/app/dashboard/relatorios/page.js
// Relatórios Executivos

import { useReportsByStatus, useReportsByQueue, useReportsByTag } from '../../../hooks/useTickets';
import { BarChart3, Loader2 } from 'lucide-react';

export default function RelatoriosPage() {
  const { data: statusReport, isLoading: loadingStatus } = useReportsByStatus();
  const { data: queueReport = [], isLoading: loadingQueue } = useReportsByQueue();
  const { data: tagReport, isLoading: loadingTag } = useReportsByTag();

  const isLoading = loadingStatus || loadingQueue || loadingTag;

  // Calcula total para percentuais
  const statusTotal = statusReport ? Object.values(statusReport).reduce((a, b) => a + b, 0) : 0;

  const statusLabels = {
    TRIAGING: 'Triagem',
    WAITING: 'Aguardando',
    IN_PROGRESS: 'Em Atendimento',
    RESOLVED: 'Resolvido',
    CLOSED: 'Fechado',
  };

  const statusColors = {
    TRIAGING: 'bg-amber-500',
    WAITING: 'bg-blue-500',
    IN_PROGRESS: 'bg-emerald-500',
    RESOLVED: 'bg-indigo-500',
    CLOSED: 'bg-slate-500',
  };

  const tagColors = [
    'bg-indigo-500',
    'bg-emerald-500',
    'bg-amber-500',
    'bg-rose-500',
    'bg-cyan-500',
    'bg-violet-500',
    'bg-orange-500',
    'bg-slate-500',
  ];

  if (isLoading) {
    return (
      <section className="h-full flex items-center justify-center">
        <Loader2 className="w-6 h-6 text-indigo-500 animate-spin" />
      </section>
    );
  }

  return (
    <section className="h-full overflow-y-auto p-4 md:p-6 space-y-6">
      <div>
        <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
          <BarChart3 className="w-4 h-4 text-indigo-500" /> Relatórios Executivos
        </h2>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
          Métricas consolidadas por status, fila e etiqueta.
        </p>
      </div>

      {/* Status Report */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-4">
          Distribuição por Status
        </h3>
        <div className="space-y-3">
          {statusReport &&
            Object.entries(statusReport).map(([status, count]) => {
              const percentage = statusTotal > 0 ? (count / statusTotal) * 100 : 0;
              return (
                <div key={status}>
                  <div className="flex items-center justify-between text-xs mb-1">
                    <span className="text-slate-600 dark:text-slate-300">
                      {statusLabels[status] || status}
                    </span>
                    <span className="font-semibold text-slate-900 dark:text-white">
                      {count} ({percentage.toFixed(0)}%)
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    <div
                      className={`h-full rounded-full ${statusColors[status] || 'bg-slate-500'}`}
                      style={{ width: `${percentage}%` }}
                    />
                  </div>
                </div>
              );
            })}
        </div>
      </div>

      {/* Queue Report */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-4">
          Tickets por Fila
        </h3>
        {queueReport.length === 0 ? (
          <p className="text-xs text-slate-400 text-center py-4">Sem dados disponíveis.</p>
        ) : (
          <div className="space-y-3">
            {queueReport.map((queue) => {
              const total = queue.total || 0;
              const maxTotal = Math.max(...queueReport.map((q) => q.total || 0), 1);
              const width = (total / maxTotal) * 100;
              return (
                <div key={queue.queueId}>
                  <div className="flex items-center justify-between text-xs mb-1">
                    <span className="text-slate-600 dark:text-slate-300">{queue.queueName}</span>
                    <span className="font-semibold text-slate-900 dark:text-white">{total}</span>
                  </div>
                  <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-indigo-500"
                      style={{ width: `${width}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Tag Report */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-4">
          Tickets por Etiqueta
        </h3>
        {!tagReport || Object.keys(tagReport).length === 0 ? (
          <p className="text-xs text-slate-400 text-center py-4">Sem dados disponíveis.</p>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
            {Object.entries(tagReport).map(([tag, count], idx) => (
              <div
                key={tag}
                className="p-3 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800"
              >
                <div className="flex items-center gap-2 mb-1">
                  <div
                    className={`w-2 h-2 rounded-full ${tagColors[idx % tagColors.length]}`}
                  />
                  <span className="text-[10px] font-medium text-slate-500 truncate">{tag}</span>
                </div>
                <p className="text-lg font-bold text-slate-900 dark:text-white">{count}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}