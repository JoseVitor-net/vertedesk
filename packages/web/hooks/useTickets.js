'use client';

// packages/web/hooks/useTickets.js
// Hooks para gerenciar tickets com React Query

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { 
  getTickets, 
  getTicket, 
  createTicket, 
  updateTicket,
  getMessages,
  sendMessage,
  getQueues,
  getTags,
  getAuditLogs,
  getReportsByStatus,
  getReportsByQueue,
  getReportsByTag,
  getWhatsAppInstances,
  connectWhatsAppInstance,
  getFeatureFlags,
  updateFeatureFlag,
  mirrorAudio,
  sendAudioMessage
} from '../lib/api';

// ===================== TICKETS =====================

export function useTickets(filters = {}) {
  return useQuery({
    queryKey: ['tickets', filters],
    queryFn: () => getTickets(filters),
    refetchInterval: 5000, // Atualiza a cada 5 segundos
    staleTime: 3000,
  });
}

export function useTicket(id) {
  return useQuery({
    queryKey: ['ticket', id],
    queryFn: () => getTicket(id),
    enabled: !!id,
    refetchInterval: 5000,
  });
}

export function useCreateTicket() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: createTicket,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tickets'] });
    },
  });
}

export function useUpdateTicket() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: ({ id, data }) => updateTicket(id, data),
    onSuccess: (data, variables) => {
      queryClient.invalidateQueries({ queryKey: ['tickets'] });
      queryClient.invalidateQueries({ queryKey: ['ticket', variables.id] });
    },
  });
}

// ===================== MESSAGES =====================

export function useMessages(ticketId) {
  return useQuery({
    queryKey: ['messages', ticketId],
    queryFn: () => getMessages(ticketId),
    enabled: !!ticketId,
    refetchInterval: 3000,
  });
}

export function useSendMessage() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: ({ ticketId, data }) => sendMessage(ticketId, data),
    onSuccess: (data, variables) => {
      queryClient.invalidateQueries({ queryKey: ['messages', variables.ticketId] });
      queryClient.invalidateQueries({ queryKey: ['ticket', variables.ticketId] });
    },
  });
}

// ===================== QUEUES =====================

export function useQueues() {
  return useQuery({
    queryKey: ['queues'],
    queryFn: getQueues,
    staleTime: 60000, // 1 minuto
  });
}

// ===================== TAGS =====================

export function useTags() {
  return useQuery({
    queryKey: ['tags'],
    queryFn: getTags,
    staleTime: 60000,
  });
}

// ===================== AUDIT =====================

export function useAuditLogs(ticketId) {
  return useQuery({
    queryKey: ['audit', ticketId],
    queryFn: () => getAuditLogs({ ticketId }),
    enabled: !!ticketId,
  });
}

// ===================== REPORTS =====================

export function useReportsByStatus(filters = {}) {
  return useQuery({
    queryKey: ['reports', 'status', filters],
    queryFn: () => getReportsByStatus(filters),
    staleTime: 60000,
  });
}

export function useReportsByQueue() {
  return useQuery({
    queryKey: ['reports', 'queue'],
    queryFn: getReportsByQueue,
    staleTime: 60000,
  });
}

export function useReportsByTag(filters = {}) {
  return useQuery({
    queryKey: ['reports', 'tag', filters],
    queryFn: () => getReportsByTag(filters),
    staleTime: 60000,
  });
}

// ===================== WHATSAPP =====================

export function useWhatsAppInstances() {
  return useQuery({
    queryKey: ['whatsapp-instances'],
    queryFn: getWhatsAppInstances,
    refetchInterval: 10000,
  });
}

export function useConnectWhatsApp() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: connectWhatsAppInstance,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['whatsapp-instances'] });
    },
  });
}

// ===================== FEATURE FLAGS =====================

export function useFeatureFlags() {
  return useQuery({
    queryKey: ['feature-flags'],
    queryFn: getFeatureFlags,
    staleTime: 60000,
  });
}

export function useUpdateFeatureFlag() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: updateFeatureFlag,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['feature-flags'] });
    },
  });
}

// ===================== AUDIO =====================

export function useMirrorAudio() {
  return useMutation({
    mutationFn: ({ audio, tenantKey, clientName }) => 
      mirrorAudio(audio, tenantKey, clientName),
  });
}

export function useSendAudio() {
  return useMutation({
    mutationFn: ({ instanceName, number, audio, format }) =>
      sendAudioMessage(instanceName, number, audio, format),
  });
}