'use client';

// packages/web/app/dashboard/atendimento/page.js
// Página de atendimento com fila e chat

import { useState } from 'react';
import { useTickets, useTicket, useMessages, useSendMessage, useQueues, useTags, useUpdateTicket } from '../../../hooks/useTickets';
import {
  Search,
  Info,
  Send,
  ImagePlus,
  Mic,
  QrCode,
  Play,
  History,
  Loader2,
  MessageSquareText,
} from 'lucide-react';

export default function AtendimentoPage() {
  const [selectedTicketId, setSelectedTicketId] = useState(null);
  const [queueFilter, setQueueFilter] = useState('ativos');
  const [queueSearch, setQueueSearch] = useState('');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [messageInput, setMessageInput] = useState('');

  // Fetch data
  const { data: tickets = [], isLoading: loadingTickets } = useTickets();
  const { data: queues = [] } = useQueues();
  const { data: tags = [] } = useTags();
  const { data: selectedTicket, isLoading: loadingTicket } = useTicket(selectedTicketId);
  const { data: messages = [] } = useMessages(selectedTicketId);
  const sendMessage = useSendMessage();
  const updateTicket = useUpdateTicket();

  // Filter tickets
  const filteredTickets = tickets.filter((t) => {
    const matchFilter = queueFilter === 'todos' || t.status !== 'CLOSED';
    const matchSearch =
      !queueSearch ||
      (t.contactId && t.contactId.toLowerCase().includes(queueSearch.toLowerCase())) ||
      (t.protocol_code && t.protocol_code.toLowerCase().includes(queueSearch.toLowerCase())) ||
      (t.tag && t.tag.toLowerCase().includes(queueSearch.toLowerCase()));
    return matchFilter && matchSearch;
  });

  const handleSend = async () => {
    if (!messageInput.trim() || !selectedTicketId) return;

    try {
      await sendMessage.mutateAsync({
        ticketId: selectedTicketId,
        data: {
          from: 'agent',
          type: 'text',
          text: messageInput.trim(),
        },
      });
      setMessageInput('');
    } catch (error) {
      console.error('Error sending message:', error);
    }
  };

  const handleUpdateStatus = async (status) => {
    if (!selectedTicketId) return;
    try {
      await updateTicket.mutateAsync({
        id: selectedTicketId,
        data: { status },
      });
    } catch (error) {
      console.error('Error updating status:', error);
    }
  };

  const handleUpdateTag = async (tag) => {
    if (!selectedTicketId) return;
    try {
      await updateTicket.mutateAsync({
        id: selectedTicketId,
        data: { tag, tagSource: 'MANUAL' },
      });
    } catch (error) {
      console.error('Error updating tag:', error);
    }
  };

  const handleUpdateQueue = async (queueId) => {
    if (!selectedTicketId) return;
    try {
      await updateTicket.mutateAsync({
        id: selectedTicketId,
        data: { queueId },
      });
    } catch (error) {
      console.error('Error updating queue:', error);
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

  return (
    <section className="h-full flex min-h-0">
      {/* Queue List */}
      <div className="w-64 md:w-72 shrink-0 border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-col min-h-0">
        <div className="p-3 border-b border-slate-200 dark:border-slate-800 space-y-2">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Buscar na fila..."
              value={queueSearch}
              onChange={(e) => setQueueSearch(e.target.value)}
              className="w-full pl-8 pr-3 py-1.5 text-xs rounded-lg bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
            />
          </div>
          <div className="flex gap-1 text-[11px] font-medium">
            <button
              onClick={() => setQueueFilter('ativos')}
              className={`flex-1 py-1 rounded-md transition ${
                queueFilter === 'ativos'
                  ? 'bg-indigo-600 text-white'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-500'
              }`}
            >
              Fila Ativa
            </button>
            <button
              onClick={() => setQueueFilter('todos')}
              className={`flex-1 py-1 rounded-md transition ${
                queueFilter === 'todos'
                  ? 'bg-indigo-600 text-white'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-500'
              }`}
            >
              Todos
            </button>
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
                : '';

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
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold truncate">
                      {ticket.contactId || 'Cliente'}
                    </span>
                    <span className="text-[10px] font-medium px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 shrink-0">
                      {ticket.channelMode === 'audio' ? 'Áudio' : 'Texto'}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                    {preview}
                  </p>
                  <div className="flex items-center justify-between mt-1.5">
                    <span className="text-[10px] font-medium text-indigo-600 dark:text-indigo-400 truncate">
                      {ticket.queue?.name || 'Sem fila'}
                    </span>
                    <span className="text-[10px] text-slate-400">{ticket.status}</span>
                  </div>
                </button>
              );
            })
          )}
        </div>
      </div>

      {/* Chat Area */}
      <div className="flex-1 flex flex-col min-w-0 min-h-0 bg-slate-50 dark:bg-slate-950">
        {/* Chat Header */}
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
                    <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400">
                      #{selectedTicket.protocol_code}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                    {selectedTicket.queue?.name || 'Sem fila'}
                  </p>
                </div>
              </div>

              <button
                onClick={() => setDrawerOpen(true)}
                title="Dados do Ticket"
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-xs font-semibold transition shrink-0"
              >
                <Info className="w-4 h-4 text-indigo-500" />
                <span className="hidden sm:inline">Dados do Ticket</span>
              </button>
            </>
          ) : (
            <span className="text-xs text-slate-400">Selecione um atendimento na fila</span>
          )}
        </div>

        {/* Messages Stream */}
        <div className="flex-1 overflow-y-auto p-4 md:p-6 space-y-3">
          {!selectedTicketId ? (
            <div className="h-full flex flex-col items-center justify-center text-slate-400">
              <MessageSquareText className="w-10 h-10 mb-2 opacity-50" />
              <p className="text-xs">Selecione um atendimento</p>
            </div>
          ) : messages.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-slate-400">
              <p className="text-xs">Nenhuma mensagem ainda</p>
            </div>
          ) : (
            messages.map((msg, idx) => {
              const isClient = msg.from === 'client';
              let body = '';

              if (msg.type === 'text') {
                body = (
                  <p className="text-xs sm:text-sm leading-relaxed whitespace-pre-wrap">
                    {msg.text}
                  </p>
                );
              } else if (msg.type === 'audio') {
                const bars = Array.from({ length: 14 }, (_, i) => (
                  <span
                    key={i}
                    className={`wave-bar w-1 rounded-full ${isClient ? 'bg-indigo-500' : 'bg-white/80'}`}
                    style={{
                      height: `${[40, 80, 55, 100, 65, 90, 45, 75, 50, 85, 60, 40, 70, 35][i]}%`,
                    }}
                  />
                ));

                body = (
                  <div className="space-y-1.5 min-w-[200px]">
                    <div className="flex items-center gap-2.5">
                      <button className="w-7 h-7 rounded-full bg-indigo-600 text-white flex items-center justify-center shrink-0">
                        <Play className="w-3.5 h-3.5 ml-0.5" />
                      </button>
                      <div className="flex items-center gap-0.5 h-5 flex-1">{bars}</div>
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
                    <img
                      src={msg.src}
                      alt="Imagem"
                      className="rounded-lg max-h-48 object-cover"
                    />
                    {msg.text && (
                      <p className="text-xs sm:text-sm leading-relaxed">{msg.text}</p>
                    )}
                  </div>
                );
              }

              const aiTag =
                msg.from === 'ai' ? (
                  <span className="text-[10px] font-bold opacity-80 block mb-1">
                    🤖 IA (Áudio espelhado)
                  </span>
                ) : null;

              return (
                <div key={msg.id || idx} className={`flex ${isClient ? 'justify-start' : 'justify-end'}`}>
                  <div
                    className={`max-w-[82%] sm:max-w-[68%] rounded-2xl px-4 py-2.5 shadow-xs ${
                      isClient
                        ? 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-tl-sm'
                        : 'bg-indigo-600 text-white rounded-tr-sm'
                    }`}
                  >
                    {aiTag}
                    {body}
                    <div
                      className={`text-[10px] mt-1 text-right ${
                        isClient ? 'text-slate-400' : 'text-indigo-200'
                      }`}
                    >
                      {msg.createdAt ? new Date(msg.createdAt).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }) : ''}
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

      {/* Slide-Over Drawer */}
      {drawerOpen && selectedTicket && (
        <>
          <div
            className="fixed inset-0 bg-slate-950/50 backdrop-blur-[1px] z-40"
            onClick={() => setDrawerOpen(false)}
          />
          <aside className="fixed top-0 right-0 h-full w-full sm:w-[360px] bg-white dark:bg-slate-900 border-l border-slate-200 dark:border-slate-800 shadow-2xl z-50 flex flex-col">
            <div className="h-14 px-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2">
                <Info className="w-4 h-4 text-indigo-500" />
                <h3 className="text-sm font-bold">Dados do Ticket</h3>
              </div>
              <button
                onClick={() => setDrawerOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-5 text-xs">
              {/* Protocol info */}
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-1">
                <div className="flex justify-between">
                  <span className="text-slate-400">Protocolo</span>
                  <span className="font-bold text-indigo-500">#{selectedTicket.protocol_code}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Cliente</span>
                  <span className="font-semibold">{selectedTicket.contactId || 'N/A'}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Status</span>
                  <span className="font-semibold">{selectedTicket.status}</span>
                </div>
              </div>

              {/* Status select */}
              <div className="space-y-3">
                <div>
                  <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">
                    Status
                  </label>
                  <select
                    value={selectedTicket.status}
                    onChange={(e) => handleUpdateStatus(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 font-semibold"
                  >
                    <option value="TRIAGING">Triagem</option>
                    <option value="WAITING">Aguardando</option>
                    <option value="IN_PROGRESS">Em Atendimento</option>
                    <option value="RESOLVED">Resolvido</option>
                    <option value="CLOSED">Fechado</option>
                  </select>
                </div>

                {/* Queue select */}
                <div>
                  <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">
                    Fila / Setor
                  </label>
                  <select
                    value={selectedTicket.queueId || ''}
                    onChange={(e) => handleUpdateQueue(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 font-semibold"
                  >
                    <option value="">Sem fila</option>
                    {queues.map((q) => (
                      <option key={q.id} value={q.id}>
                        {q.name}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Tag select */}
                <div className="p-3 rounded-xl border border-indigo-500/30 bg-indigo-50/40 dark:bg-indigo-950/20 space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="text-[10px] font-bold uppercase text-indigo-600 dark:text-indigo-300">
                      Etiqueta / Categoria
                    </label>
                    <span
                      className={`text-[9px] font-bold px-1.5 py-0.5 rounded ${
                        selectedTicket.tagSource === 'MANUAL'
                          ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                          : 'bg-indigo-500/15 text-indigo-600 dark:text-indigo-300'
                      }`}
                    >
                      {selectedTicket.tagSource === 'MANUAL' ? 'Manual' : 'Sugerida IA'}
                    </span>
                  </div>
                  <select
                    value={selectedTicket.tag || ''}
                    onChange={(e) => handleUpdateTag(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 font-semibold"
                  >
                    <option value="">Sem etiqueta</option>
                    {tags.map((tag) => (
                      <option key={tag.id} value={tag.name}>
                        {tag.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* AI Summary */}
              {selectedTicket.aiSummary && (
                <div>
                  <h4 className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-2">
                    Resumo IA
                  </h4>
                  <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed bg-slate-50 dark:bg-slate-950 p-3 rounded-lg border border-slate-200 dark:border-slate-800">
                    {selectedTicket.aiSummary}
                  </p>
                </div>
              )}
            </div>
          </aside>
        </>
      )}
    </section>
  );
}