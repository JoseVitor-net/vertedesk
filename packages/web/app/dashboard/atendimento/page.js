'use client';

// packages/web/app/dashboard/atendimento/page.js
// Atendimento em 3 colunas: fila | conversa | dados do ticket

import { useState } from 'react';
import {
  useTickets,
  useTicket,
  useMessages,
  useSendMessage,
  useQueues,
  useTags,
  useUpdateTicket,
} from '../../../hooks/useTickets';
import {
  Search,
  Info,
  Send,
  ImagePlus,
  Mic,
  Play,
  Loader2,
  MessageSquareText,
  X,
  CheckCircle2,
  Sparkles,
  FileText,
} from 'lucide-react';

const STATUS_LABELS = {
  TRIAGING: 'Triagem',
  WAITING: 'Aguardando',
  IN_PROGRESS: 'Em Atendimento',
  RESOLVED: 'Resolvido',
  CLOSED: 'Fechado',
};

const STATUS_BADGE = {
  TRIAGING: 'bg-amber-500/10 text-amber-600 dark:text-amber-400',
  WAITING: 'bg-blue-500/10 text-blue-600 dark:text-blue-400',
  IN_PROGRESS: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400',
  RESOLVED: 'bg-indigo-500/10 text-indigo-600 dark:text-indigo-400',
  CLOSED: 'bg-slate-500/10 text-slate-500 dark:text-slate-400',
};

export default function AtendimentoPage() {
  const [selectedTicketId, setSelectedTicketId] = useState(null);
  const [queueFilter, setQueueFilter] = useState('ativos');
  const [queueSearch, setQueueSearch] = useState('');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [messageInput, setMessageInput] = useState('');
  const [toast, setToast] = useState(null);

  const notify = (msg, type = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 2600);
  };

  // Fetch data
  const { data: tickets = [], isLoading: loadingTickets } = useTickets();
  const { data: queues = [] } = useQueues();
  const { data: tags = [] } = useTags();
  const { data: selectedTicket, isLoading: loadingTicket } = useTicket(selectedTicketId);
  const { data: messages = [] } = useMessages(selectedTicketId);
  const sendMessage = useSendMessage();
  const updateTicket = useUpdateTicket();

  // Filtro da fila
  const filteredTickets = tickets.filter((t) => {
    const matchFilter =
      queueFilter === 'ativos'
        ? t.status !== 'CLOSED'
        : queueFilter === 'todos'
        ? true
        : t.status === queueFilter;
    const matchSearch =
      !queueSearch ||
      (t.contactId && t.contactId.toLowerCase().includes(queueSearch.toLowerCase())) ||
      (t.protocol_code && t.protocol_code.toLowerCase().includes(queueSearch.toLowerCase())) ||
      (t.tag && t.tag.toLowerCase().includes(queueSearch.toLowerCase()));
    return matchFilter && matchSearch;
  });

  const activeCount = tickets.filter((t) => t.status !== 'CLOSED').length;

  const handleSend = async () => {
    if (!messageInput.trim() || !selectedTicketId) return;
    try {
      await sendMessage.mutateAsync({
        ticketId: selectedTicketId,
        data: { from: 'agent', type: 'text', text: messageInput.trim() },
      });
      setMessageInput('');
    } catch (error) {
      console.error('Error sending message:', error);
      notify('Erro ao enviar mensagem', 'error');
    }
  };

  const handleUpdateStatus = async (status) => {
    if (!selectedTicketId) return;
    try {
      await updateTicket.mutateAsync({ id: selectedTicketId, data: { status } });
      notify(`Status atualizado: ${STATUS_LABELS[status] || status}`);
    } catch (error) {
      console.error('Error updating status:', error);
      notify('Erro ao atualizar status', 'error');
    }
  };

  const handleUpdateTag = async (tag) => {
    if (!selectedTicketId) return;
    try {
      await updateTicket.mutateAsync({ id: selectedTicketId, data: { tag, tagSource: 'MANUAL' } });
      notify(`Etiqueta atualizada: ${tag}`);
    } catch (error) {
      console.error('Error updating tag:', error);
      notify('Erro ao atualizar etiqueta', 'error');
    }
  };

  const handleUpdateQueue = async (queueId) => {
    if (!selectedTicketId) return;
    try {
      await updateTicket.mutateAsync({ id: selectedTicketId, data: { queueId } });
      notify('Ticket transferido de fila');
    } catch (error) {
      console.error('Error updating queue:', error);
      notify('Erro ao transferir ticket', 'error');
    }
  };

  const getInitials = (name) => {
    if (!name) return '?';
    return name
      .split(' ')
      .map((w) => w[0])
      .join('')
      .slice(0, 2)
      .toUpperCase();
  };

  // Painel de dados do ticket (coluna fixa no XL e drawer abaixo disso)
  const detailsPanel = selectedTicket ? (
    <div className="p-4 space-y-5 text-xs">
      {/* Protocolo */}
      <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-1.5">
        <p className="text-[9px] font-bold uppercase tracking-wider text-slate-400">Protocolo</p>
        <p className="text-lg font-bold text-indigo-500 dark:text-indigo-400 tabular-nums">
          #{selectedTicket.protocol_code}
        </p>
        <p className="text-[11px] font-medium text-slate-600 dark:text-slate-300">
          {selectedTicket.contactId || 'Cliente'} ·{' '}
          {selectedTicket.openedAt
            ? new Date(selectedTicket.openedAt).toLocaleString('pt-BR', {
                day: '2-digit',
                month: '2-digit',
                hour: '2-digit',
                minute: '2-digit',
              })
            : ''}
        </p>
      </div>

      {/* Status */}
      <div>
        <label className="block text-[9px] font-bold uppercase tracking-wider text-slate-400 mb-1">
          Status
        </label>
        <select
          value={selectedTicket.status}
          onChange={(e) => handleUpdateStatus(e.target.value)}
          className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 font-semibold focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
        >
          <option value="TRIAGING">Triagem</option>
          <option value="WAITING">Aguardando</option>
          <option value="IN_PROGRESS">Em Atendimento</option>
          <option value="RESOLVED">Resolvido</option>
          <option value="CLOSED">Fechado</option>
        </select>
      </div>

      {/* Fila */}
      <div>
        <label className="block text-[9px] font-bold uppercase tracking-wider text-slate-400 mb-1">
          Fila / Setor
        </label>
        <select
          value={selectedTicket.queueId || ''}
          onChange={(e) => handleUpdateQueue(e.target.value)}
          className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 font-semibold focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
        >
          <option value="">Sem fila</option>
          {queues.map((q) => (
            <option key={q.id} value={q.id}>
              {q.name}
            </option>
          ))}
        </select>
      </div>

      {/* Etiqueta */}
      <div className="p-3 rounded-xl border border-indigo-500/30 bg-indigo-50/40 dark:bg-indigo-950/20 space-y-2">
        <div className="flex items-center justify-between">
          <label className="text-[9px] font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-300">
            Etiqueta / Categoria
          </label>
          <span
            className={`text-[9px] font-bold px-1.5 py-0.5 rounded ${
              selectedTicket.tagSource === 'MANUAL'
                ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                : 'bg-indigo-500/15 text-indigo-600 dark:text-indigo-300'
            }`}
          >
            {selectedTicket.tagSource === 'MANUAL' ? 'Manual' : 'IA'}
          </span>
        </div>
        <select
          value={selectedTicket.tag || ''}
          onChange={(e) => handleUpdateTag(e.target.value)}
          className="w-full px-3 py-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 font-semibold focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
        >
          <option value="">Sem etiqueta</option>
          {tags.map((tag) => (
            <option key={tag.id} value={tag.name}>
              {tag.name}
            </option>
          ))}
        </select>
      </div>

      {/* Resumo IA */}
      {selectedTicket.aiSummary && (
        <div>
          <h4 className="text-[9px] font-bold uppercase tracking-wider text-slate-400 mb-2 flex items-center gap-1">
            <Sparkles className="w-3 h-3 text-indigo-500" /> Resumo IA
          </h4>
          <p className="text-[11px] leading-relaxed bg-slate-50 dark:bg-slate-950 p-3 rounded-lg border border-slate-200 dark:border-slate-800">
            {selectedTicket.aiSummary}
          </p>
        </div>
      )}
    </div>
  ) : (
    <div className="p-6 text-center text-[11px] text-slate-400">
      Nenhum ticket selecionado.
    </div>
  );

  return (
    <section className="h-full flex min-h-0 relative">
      {/* Coluna 1 - Fila */}
      <div className="w-64 md:w-72 shrink-0 border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-col min-h-0">
        <div className="p-3 border-b border-slate-200 dark:border-slate-800 space-y-2">
          <div className="flex items-center justify-between">
            <h2 className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Fila de Chamados
            </h2>
            <span className="text-[10px] font-bold text-indigo-500">{activeCount} ativos</span>
          </div>
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Buscar cliente ou protocolo..."
              value={queueSearch}
              onChange={(e) => setQueueSearch(e.target.value)}
              className="w-full pl-8 pr-3 py-1.5 text-xs rounded-lg bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
            />
          </div>
          <div className="grid grid-cols-3 gap-1 text-[10px] font-semibold">
            {[
              { key: 'ativos', label: 'Ativos' },
              { key: 'WAITING', label: 'Aguard.' },
              { key: 'IN_PROGRESS', label: 'Atend.' },
            ].map((f) => (
              <button
                key={f.key}
                onClick={() => setQueueFilter(f.key)}
                className={`py-1 rounded-md transition ${
                  queueFilter === f.key
                    ? 'bg-indigo-600 text-white'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800/70">
          {loadingTickets ? (
            <div className="p-6 text-center">
              <Loader2 className="w-4 h-4 text-indigo-500 animate-spin mx-auto" />
            </div>
          ) : filteredTickets.length === 0 ? (
            <div className="p-6 text-center text-xs text-slate-400">Fila vazia.</div>
          ) : (
            filteredTickets.map((ticket) => {
              const isSelected = ticket.protocol_code === selectedTicketId;
              const lastMsg = ticket.messages?.[ticket.messages.length - 1];
              const preview = lastMsg
                ? lastMsg.type === 'audio'
                  ? '🎤 Áudio'
                  : lastMsg.type === 'image'
                  ? '📷 Imagem'
                  : lastMsg.text
                : 'Sem mensagens';
              return (
                <button
                  key={ticket.protocol_code}
                  onClick={() => setSelectedTicketId(ticket.protocol_code)}
                  className={`w-full text-left p-3 transition border-l-2 ${
                    isSelected
                      ? 'bg-indigo-50/70 dark:bg-indigo-500/10 border-l-indigo-500'
                      : 'border-l-transparent hover:bg-slate-50 dark:hover:bg-slate-800/40'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-lg bg-slate-200 dark:bg-slate-800 text-[10px] font-bold flex items-center justify-center shrink-0">
                      {getInitials(ticket.contactId || 'Cliente')}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-xs font-semibold truncate">
                          {ticket.contactId || 'Cliente'}
                        </span>
                        <span className="text-[9px] text-slate-400 shrink-0">
                          {ticket.openedAt
                            ? new Date(ticket.openedAt).toLocaleTimeString('pt-BR', {
                                hour: '2-digit',
                                minute: '2-digit',
                              })
                            : ''}
                        </span>
                      </div>
                      <p className="text-[10px] font-semibold text-indigo-500 dark:text-indigo-400 tabular-nums truncate">
                        #{ticket.protocol_code}
                      </p>
                    </div>
                  </div>
                  <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate mt-1">
                    {preview}
                  </p>
                  <div className="flex items-center justify-between mt-1.5 gap-1">
                    <span className="text-[9px] px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 truncate">
                      {ticket.queue?.name || 'Sem fila'}
                    </span>
                    <span
                      className={`text-[8px] font-bold uppercase px-1.5 py-0.5 rounded shrink-0 ${
                        STATUS_BADGE[ticket.status] || STATUS_BADGE.CLOSED
                      }`}
                    >
                      {STATUS_LABELS[ticket.status] || ticket.status}
                    </span>
                  </div>
                </button>
              );
            })
          )}
        </div>
      </div>

      {/* Coluna 2 - Chat */}
      <div className="flex-1 flex flex-col min-w-0 min-h-0 bg-slate-50 dark:bg-slate-950">
        {/* Header do chat */}
        <div className="h-14 shrink-0 px-4 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
          {selectedTicket ? (
            <>
              <div className="min-w-0 flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-full bg-indigo-500/15 text-indigo-600 dark:text-indigo-300 font-bold text-xs flex items-center justify-center shrink-0">
                  {getInitials(selectedTicket.contactId)}
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold truncate">
                      {selectedTicket.contactId || 'Cliente'}
                    </span>
                    <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-indigo-500/10 text-indigo-500 dark:text-indigo-400 tabular-nums">
                      #{selectedTicket.protocol_code}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                    {selectedTicket.queue?.name || 'Sem fila'} ·{' '}
                    {STATUS_LABELS[selectedTicket.status] || selectedTicket.status}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {selectedTicket.status !== 'CLOSED' && (
                  <button
                    onClick={() => handleUpdateStatus('CLOSED')}
                    className="hidden sm:inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 hover:bg-emerald-500/20 transition"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" /> Finalizar
                  </button>
                )}
                <button
                  onClick={() => setDrawerOpen(true)}
                  title="Dados do Ticket"
                  className="xl:hidden inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-xs font-semibold transition"
                >
                  <Info className="w-4 h-4 text-indigo-500" />
                </button>
              </div>
            </>
          ) : (
            <span className="text-xs text-slate-400">Selecione um atendimento na fila</span>
          )}
        </div>

        {/* Mensagens */}
        <div className="flex-1 overflow-y-auto p-4 md:p-6 space-y-3">
          {!selectedTicketId ? (
            <div className="h-full flex flex-col items-center justify-center text-slate-400">
              <MessageSquareText className="w-10 h-10 mb-2 opacity-50" />
              <p className="text-xs">Selecione um atendimento</p>
            </div>
          ) : loadingTicket ? (
            <div className="h-full flex items-center justify-center">
              <Loader2 className="w-5 h-5 text-indigo-500 animate-spin" />
            </div>
          ) : messages.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-slate-400">
              <FileText className="w-8 h-8 mb-2 opacity-50" />
              <p className="text-xs">Nenhuma mensagem ainda</p>
            </div>
          ) : (
            messages.map((msg, idx) => {
              const isClient = msg.from === 'client';
              let body = null;

              if (msg.type === 'text') {
                body = (
                  <p className="text-xs sm:text-sm leading-relaxed whitespace-pre-wrap">
                    {msg.text}
                  </p>
                );
              } else if (msg.type === 'audio') {
                const heights = [40, 80, 55, 100, 65, 90, 45, 75, 50, 85, 60, 40, 70, 35];
                body = (
                  <div className="space-y-1.5 min-w-[200px]">
                    <div className="flex items-center gap-2.5">
                      <button className="w-7 h-7 rounded-full bg-indigo-600 text-white flex items-center justify-center shrink-0">
                        <Play className="w-3.5 h-3.5 ml-0.5" />
                      </button>
                      <div className="flex items-center gap-0.5 h-5 flex-1">
                        {heights.map((h, i) => (
                          <span
                            key={i}
                            className={`wave-bar w-1 rounded-full ${
                              isClient ? 'bg-indigo-500' : 'bg-white/80'
                            }`}
                            style={{ height: `${h}%` }}
                          />
                        ))}
                      </div>
                      <span className="text-[10px] opacity-80">{msg.duration || '0:10'}</span>
                    </div>
                    {msg.transcription && (
                      <p className="text-[11px] italic opacity-90 pt-1 border-t border-slate-200 dark:border-slate-700">
                        {msg.transcription}
                      </p>
                    )}
                  </div>
                );
              } else if (msg.type === 'image') {
                body = (
                  <div className="space-y-1">
                    <img src={msg.src} alt="Imagem" className="rounded-lg max-h-48 object-cover" />
                    {msg.text && <p className="text-xs sm:text-sm leading-relaxed">{msg.text}</p>}
                  </div>
                );
              }

              return (
                <div key={msg.id || idx} className={`flex ${isClient ? 'justify-start' : 'justify-end'}`}>
                  <div
                    className={`max-w-[82%] sm:max-w-[68%] rounded-2xl px-4 py-2.5 ${
                      isClient
                        ? 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-tl-sm'
                        : msg.from === 'ai'
                        ? 'bg-slate-800 text-slate-100 border border-indigo-500/30 rounded-tr-sm'
                        : 'bg-indigo-600 text-white rounded-tr-sm'
                    }`}
                  >
                    {msg.from === 'ai' && (
                      <span className="text-[10px] font-bold text-indigo-300 block mb-1 flex items-center gap-1">
                        <Sparkles className="w-3 h-3" /> IA (Áudio espelhado)
                      </span>
                    )}
                    {body}
                    <div
                      className={`text-[10px] mt-1 text-right ${
                        isClient ? 'text-slate-400' : 'text-indigo-200'
                      }`}
                    >
                      {msg.createdAt
                        ? new Date(msg.createdAt).toLocaleTimeString('pt-BR', {
                            hour: '2-digit',
                            minute: '2-digit',
                          })
                        : ''}
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Composer */}
        {selectedTicketId && (
          <div className="shrink-0 p-3 md:p-4 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800">
            <div className="flex items-center justify-between gap-2 mb-2">
              <div className="flex items-center gap-1.5 flex-wrap">
                <label className="p-1.5 rounded-md text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer transition">
                  <ImagePlus className="w-4 h-4" />
                  <input type="file" accept="image/*" className="hidden" />
                </label>
                <button
                  title="Simular áudio"
                  className="p-1.5 rounded-md text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-1 text-[11px] font-semibold transition"
                >
                  <Mic className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="flex items-end gap-2">
              <textarea
                rows="1"
                value={messageInput}
                onChange={(e) => setMessageInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    handleSend();
                  }
                }}
                placeholder="Digite sua mensagem..."
                className="flex-1 resize-none rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/30 max-h-32"
              />
              <button
                onClick={handleSend}
                disabled={sendMessage.isPending || !messageInput.trim()}
                className="h-10 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold flex items-center gap-1.5 shrink-0 transition disabled:opacity-50"
              >
                {sendMessage.isPending ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Send className="w-3.5 h-3.5" />
                )}
                <span className="hidden sm:inline">Enviar</span>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Coluna 3 - Dados do ticket (fixa em XL) */}
      <aside className="hidden xl:flex w-80 shrink-0 border-l border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex-col min-h-0">
        <div className="h-14 px-4 border-b border-slate-200 dark:border-slate-800 flex items-center gap-2 shrink-0">
          <Info className="w-4 h-4 text-indigo-500" />
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
            Dados do Ticket
          </h2>
        </div>
        <div className="flex-1 overflow-y-auto">{detailsPanel}</div>
      </aside>

      {/* Drawer (abaixo de XL) */}
      {drawerOpen && selectedTicket && (
        <>
          <div
            className="fixed inset-0 bg-slate-950/50 backdrop-blur-[1px] z-40"
            onClick={() => setDrawerOpen(false)}
          />
          <aside className="fixed top-0 right-0 h-full w-full sm:w-[360px] bg-white dark:bg-slate-900 border-l border-slate-200 dark:border-slate-800 shadow-2xl z-50 flex flex-col xl:hidden">
            <div className="h-14 px-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2">
                <Info className="w-4 h-4 text-indigo-500" />
                <h3 className="text-sm font-bold">Dados do Ticket</h3>
              </div>
              <button
                onClick={() => setDrawerOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto">{detailsPanel}</div>
          </aside>
        </>
      )}

      {/* Toast */}
      {toast && (
        <div className="fixed bottom-4 right-4 z-[60] pointer-events-none">
          <div
            className={`px-3.5 py-2 rounded-lg text-xs font-medium shadow-lg ${
              toast.type === 'error'
                ? 'bg-red-600 text-white'
                : 'bg-emerald-600 text-white'
            }`}
          >
            {toast.msg}
          </div>
        </div>
      )}
    </section>
  );
}
