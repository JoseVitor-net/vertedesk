'use client';

// packages/web/app/dashboard/relatorios/page.js
// Relatórios & SLA com KPIs e gráficos (SVG nativo, sem dependências)

import { useReportsByStatus, useReportsByQueue, useReportsByTag } from '../../../hooks/useTickets';
import { BarChart3, Loader2, Ticket, Clock, Headset, CheckCircle2 } from 'lucide-react';

const STATUS_LABELS = {
  TRIAGING: 'Triagem',
  WAITING: 'Aguardando',
  IN_PROGRESS: 'Em Atendimento',
  RESOLVED: 'Resolvido',
  CLOSED: 'Fechado',
};

const STATUS_COLORS = {
  TRIAGING: '#f59e0b',
  WAITING: '#3b82f6',
  IN_PROGRESS: '#10b981',
  RESOLVED: '#6366f1',
  CLOSED: '#64748b',
};

export default function RelatoriosPage() {
  const { data: statusReport, isLoading: loadingStatus } = useReportsByStatus();
  const { data: queueReport = [], isLoading: loadingQueue } = useReportsByQueue();
  const { data: tagReport, isLoading: loadingTag } = useReportsByTag();

  const isLoading = loadingStatus || loadingQueue || loadingTag;

  const statusEntries = statusReport ? Object.entries(statusReport) : [];
  const statusTotal = statusEntries.reduce((a, [, b]) => a + b, 0);

  const kpis = [
    {
      label: 'Total de Tickets',
      value: statusTotal,
      icon: Ticket,
      color: 'text-indigo-500',
      bg: 'bg-indigo-500/10',
    },
    {
      label: 'Em Atendimento',
      value: statusReport?.IN_PROGRESS || 0,
      icon: Headset,
      color: 'text-emerald-500',
      bg: 'bg-emerald-500/10',
    },
    {
      label: 'Aguardando',
      value: statusReport?.WAITING || 0,
      icon: Clock,
      color: 'text-blue-500',
      bg: 'bg-blue-500/10',
    },
    {
      label: 'Resolvidos / Fechados',
      value: (statusReport?.RESOLVED || 0) + (statusReport?.CLOSED || 0),
      icon: CheckCircle2,
      color: 'text-violet-500',
      bg: 'bg-violet-500/10',
    },
  ];

  // Donut SVG
  const donutRadius = 42;
  const donutCirc = 2 * Math.PI * donutRadius;
  let donutOffset = 0;
  const donutSegments = statusEntries.map(([status, count]) => {
    const fraction = statusTotal > 0 ? count / statusTotal : 0;
    const segment = {
      status,
      count,
      dash: fraction * donutCirc,
      offset: donutOffset,
      color: STATUS_COLORS[status] || '#64748b',
    };
    donutOffset += fraction * donutCirc;
    return segment;
  });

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
    <section className="h-full overflow-y-auto p-4 md:p-6 space-y-5">
      <div>
        <h2 className="text-base font-bold flex items-center gap-2">
          <BarChart3 className="w-4 h-4 text-indigo-500" /> Relatórios & SLA
        </h2>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
          Indicadores operacionais da empresa selecionada.
        </p>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {kpis.map((k) => (
          <div
            key={k.label}
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 flex items-start justify-between"
          >
            <div>
              <p className="text-[9px] font-bold uppercase tracking-wider text-slate-400">
                {k.label}
              </p>
              <p className="text-2xl font-bold tabular-nums mt-1">{k.value}</p>
            </div>
            <div className={`w-8 h-8 rounded-lg ${k.bg} ${k.color} flex items-center justify-center shrink-0`}>
              <k.icon className="w-4 h-4" />
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Donut por status */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <h3 className="text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-4">
            Distribuição por Status
          </h3>
          {statusTotal === 0 ? (
            <p className="text-xs text-slate-400 text-center py-10">Sem dados disponíveis.</p>
          ) : (
            <div className="flex items-center gap-6">
              <div className="relative w-36 h-36 shrink-0">
                <svg viewBox="0 0 110 110" className="w-full h-full -rotate-90">
                  <circle cx="55" cy="55" r={donutRadius} fill="none" strokeWidth="12" className="stroke-slate-100 dark:stroke-slate-800" />
                  {donutSegments.map((s) => (
                    <circle
                      key={s.status}
                      cx="55"
                      cy="55"
                      r={donutRadius}
                      fill="none"
                      stroke={s.color}
                      strokeWidth="12"
                      strokeDasharray={`${s.dash} ${donutCirc - s.dash}`}
                      strokeDashoffset={-s.offset}
                      strokeLinecap="butt"
                    />
                  ))}
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-2xl font-bold tabular-nums">{statusTotal}</span>
                  <span className="text-[9px] text-slate-400 font-medium">tickets</span>
                </div>
              </div>
              <div className="flex-1 space-y-2 min-w-0">
                {donutSegments.map((s) => (
                  <div key={s.status} className="flex items-center justify-between gap-2 text-xs">
                    <span className="flex items-center gap-2 min-w-0">
                      <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: s.color }} />
                      <span className="truncate text-slate-600 dark:text-slate-300">
                        {STATUS_LABELS[s.status] || s.status}
                      </span>
                    </span>
                    <span className="font-semibold tabular-nums shrink-0">{s.count}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Barras por fila */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <h3 className="text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-4">
            Atendimentos por Fila
          </h3>
          {queueReport.length === 0 ? (
            <p className="text-xs text-slate-400 text-center py-10">Sem dados disponíveis.</p>
          ) : (
            <div className="space-y-3">
              {queueReport.map((queue) => {
                const total = queue.total || 0;
                const maxTotal = Math.max(...queueReport.map((q) => q.total || 0), 1);
                const width = (total / maxTotal) * 100;
                return (
                  <div key={queue.queueId}>
                    <div className="flex items-center justify-between text-xs mb-1">
                      <span className="text-slate-600 dark:text-slate-300 truncate">
                        {queue.queueName}
                      </span>
                      <span className="font-semibold tabular-nums">{total}</span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-violet-500 transition-all"
                        style={{ width: `${width}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Etiquetas */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
        <h3 className="text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-4">
          Volume por Etiqueta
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
                  <div className={`w-2 h-2 rounded-full ${tagColors[idx % tagColors.length]}`} />
                  <span className="text-[10px] font-medium text-slate-500 truncate">{tag}</span>
                </div>
                <p className="text-lg font-bold tabular-nums">{count}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
