'use client';

// packages/web/app/dashboard/modulos/page.js
// Módulos / Feature Flags por Tenant

import { useFeatureFlags, useUpdateFeatureFlag } from '../../../hooks/useTickets';
import { Blocks, Loader2 } from 'lucide-react';

const MODULE_DEFINITIONS = [
  {
    key: 'aiText',
    name: 'Triagem IA por Texto',
    desc: 'Interpreta mensagens informais, classifica intenção e encaminha para a fila.',
  },
  {
    key: 'aiAudio',
    name: 'Resposta em Áudio pela IA',
    desc: 'Espelhamento automático: quando o cliente envia áudio, a IA responde em áudio.',
  },
  {
    key: 'protocol',
    name: 'Protocolo Formal de Ticket',
    desc: 'Gera número único (#2026-XXXXXX) exibido no cabeçalho e auditável.',
  },
  {
    key: 'manualTag',
    name: 'Etiquetagem Manual e Auditoria',
    desc: 'Permite corrigir etiquetas sugeridas pela IA com log de quem alterou.',
  },
  {
    key: 'pix',
    name: 'Módulo Pix / Cobrança',
    desc: 'Habilita botão de geração rápida de cobrança Pix dentro do atendimento.',
  },
  {
    key: 'catalog',
    name: 'Catálogo de Produtos / Pedidos',
    desc: 'Suporte a consulta de pedidos, trocas e itens diretamente no chat.',
  },
  {
    key: 'sla',
    name: 'Gestão de SLA e Escalonamento',
    desc: 'Monitoramento de tempo de resposta e alertas de fila crítica.',
  },
];

export default function ModulosPage() {
  const { data: flags = [], isLoading } = useFeatureFlags();
  const updateFlag = useUpdateFeatureFlag();

  // Converte array de flags para objeto { key: value }
  const flagsMap = {};
  flags.forEach((flag) => {
    flagsMap[flag.key] = flag.value;
  });

  const handleToggle = async (key) => {
    const currentValue = flagsMap[key] || false;
    try {
      await updateFlag.mutateAsync({
        key,
        value: !currentValue,
        reason: 'Alterado via interface',
      });
    } catch (error) {
      console.error('Error updating flag:', error);
    }
  };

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
        <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
          <Blocks className="w-4 h-4 text-indigo-500" /> Módulos Ativos
        </h2>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
          Ative ou desative funcionalidades. As alterações refletem imediatamente na interface.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {MODULE_DEFINITIONS.map((module) => {
          const isEnabled = flagsMap[module.key] || false;
          return (
            <div
              key={module.key}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-2"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold">{module.name}</h3>
                <button
                  onClick={() => handleToggle(module.key)}
                  disabled={updateFlag.isPending}
                  className={`w-10 h-5 rounded-full transition relative ${
                    isEnabled ? 'bg-indigo-600' : 'bg-slate-300 dark:bg-slate-700'
                  } ${updateFlag.isPending ? 'opacity-50' : ''}`}
                >
                  <div
                    className={`w-4 h-4 rounded-full bg-white shadow absolute top-0.5 transition ${
                      isEnabled ? 'translate-x-5' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">{module.desc}</p>
              <div className="flex items-center gap-1.5">
                <span
                  className={`text-[10px] font-semibold px-1.5 py-0.5 rounded ${
                    isEnabled
                      ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                      : 'bg-slate-500/10 text-slate-500 dark:text-slate-400'
                  }`}
                >
                  {isEnabled ? 'Ativo' : 'Inativo'}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}