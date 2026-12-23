// packages/web/lib/api.js
// Client API para o frontend Vértice Desk

import axios from 'axios';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Interceptor para adicionar token JWT
api.interceptors.request.use(
  (config) => {
    if (typeof window !== 'undefined') {
      const token = localStorage.getItem('vdesk_token');
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Interceptor para tratar respostas de erro
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      // Token expirado - limpa e redireciona para login
      if (typeof window !== 'undefined') {
        localStorage.removeItem('vdesk_token');
        localStorage.removeItem('vdesk_user');
        window.location.href = '/';
      }
    }
    return Promise.reject(error);
  }
);

// ===================== AUTH =====================

export async function login(email, password) {
  const { data } = await api.post('/api/auth/login', { email, password });
  
  if (typeof window !== 'undefined') {
    localStorage.setItem('vdesk_token', data.token);
    localStorage.setItem('vdesk_user', JSON.stringify(data.user));
  }
  
  return data;
}

export function logout() {
  if (typeof window !== 'undefined') {
    localStorage.removeItem('vdesk_token');
    localStorage.removeItem('vdesk_user');
    window.location.href = '/';
  }
}

export function getStoredUser() {
  if (typeof window !== 'undefined') {
    const userStr = localStorage.getItem('vdesk_user');
    return userStr ? JSON.parse(userStr) : null;
  }
  return null;
}

export function getToken() {
  if (typeof window !== 'undefined') {
    return localStorage.getItem('vdesk_token');
  }
  return null;
}

// ===================== TICKETS =====================

export async function getTickets(filters = {}) {
  const params = new URLSearchParams();
  if (filters.queueId) params.append('queueId', filters.queueId);
  if (filters.status) params.append('status', filters.status);
  if (filters.assignedToId) params.append('assignedToId', filters.assignedToId);
  
  const { data } = await api.get(`/api/tickets?${params.toString()}`);
  return data;
}

export async function getTicket(id) {
  const { data } = await api.get(`/api/tickets/${id}`);
  return data;
}

export async function createTicket(payload) {
  const { data } = await api.post('/api/tickets', payload);
  return data;
}

export async function updateTicket(id, payload) {
  const { data } = await api.patch(`/api/tickets/${id}`, payload);
  return data;
}

// ===================== MESSAGES =====================

export async function getMessages(ticketId) {
  const { data } = await api.get(`/api/tickets/${ticketId}/messages`);
  return data;
}

export async function sendMessage(ticketId, payload) {
  const { data } = await api.post(`/api/tickets/${ticketId}/messages`, payload);
  return data;
}

// ===================== QUEUES =====================

export async function getQueues() {
  const { data } = await api.get('/api/queues');
  return data;
}

export async function createQueue(payload) {
  const { data } = await api.post('/api/queues', payload);
  return data;
}

export async function updateQueue(id, payload) {
  const { data } = await api.put(`/api/queues/${id}`, payload);
  return data;
}

export async function deleteQueue(id) {
  await api.delete(`/api/queues/${id}`);
}

// ===================== TAGS =====================

export async function getTags() {
  const { data } = await api.get('/api/tags');
  return data;
}

export async function createTag(payload) {
  const { data } = await api.post('/api/tags', payload);
  return data;
}

// ===================== AUDIT =====================

export async function getAuditLogs(filters = {}) {
  const params = new URLSearchParams();
  if (filters.ticketId) params.append('ticketId', filters.ticketId);
  if (filters.actorRole) params.append('actorRole', filters.actorRole);
  
  const { data } = await api.get(`/api/audit?${params.toString()}`);
  return data;
}

// ===================== WHATSAPP =====================

export async function getWhatsAppInstances() {
  const { data } = await api.get('/api/whatsapp/instances');
  return data;
}

export async function createWhatsAppInstance(payload) {
  const { data } = await api.post('/api/whatsapp/instances', payload);
  return data;
}

export async function connectWhatsAppInstance(id) {
  const { data } = await api.post(`/api/whatsapp/instances/${id}/connect`);
  return data;
}

export async function getWhatsAppStatus(id) {
  const { data } = await api.get(`/api/whatsapp/instances/${id}/status`);
  return data;
}

// ===================== REPORTS =====================

export async function getReportsByStatus(filters = {}) {
  const params = new URLSearchParams();
  if (filters.startDate) params.append('startDate', filters.startDate);
  if (filters.endDate) params.append('endDate', filters.endDate);
  
  const { data } = await api.get(`/api/reports/tickets-by-status?${params.toString()}`);
  return data;
}

export async function getReportsByQueue() {
  const { data } = await api.get('/api/reports/tickets-by-queue');
  return data;
}

export async function getReportsByTag(filters = {}) {
  const params = new URLSearchParams();
  if (filters.startDate) params.append('startDate', filters.startDate);
  if (filters.endDate) params.append('endDate', filters.endDate);
  
  const { data } = await api.get(`/api/reports/tickets-by-tag?${params.toString()}`);
  return data;
}

// ===================== FEATURE FLAGS =====================

export async function getFeatureFlags() {
  const { data } = await api.get('/api/feature-flags');
  return data;
}

export async function updateFeatureFlag(payload) {
  const { data } = await api.post('/api/feature-flags', payload);
  return data;
}

// ===================== AUDIO =====================

export async function transcribeAudio(audio) {
  const { data } = await api.post('/api/audio/transcribe', { audio });
  return data;
}

export async function textToSpeech(text, engine, voice) {
  const { data } = await api.post('/api/audio/tts', { text, engine, voice });
  return data;
}

export async function mirrorAudio(audio, tenantKey, clientName) {
  const { data } = await api.post('/api/audio/mirror', { audio, tenantKey, clientName });
  return data;
}

export async function sendAudioMessage(instanceName, number, audio, format) {
  const { data } = await api.post('/api/audio/send', { instanceName, number, audio, format });
  return data;
}

// ===================== TENANTS (Super Admin) =====================

export async function getTenants() {
  const { data } = await api.get('/api/tenants');
  return data;
}

export async function getTenant(key) {
  const { data } = await api.get(`/api/tenants/${key}`);
  return data;
}

export default api;