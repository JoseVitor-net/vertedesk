import Fastify from 'fastify';
import cors from '@fastify/cors';
import websocket from '@fastify/websocket';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import axios from 'axios';
import { PrismaClient } from '@prisma/client';
import { v4 as uuidv4 } from 'uuid';
import dotenv from 'dotenv';
import { createClient as createRedisClient } from 'redis';
import * as Minio from 'minio';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import { readFileSync } from 'fs';

// ===================== CONFIGURAÇÃO =====================
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Carrega o .env da RAIZ do projeto (funciona rodando de qualquer pasta)
dotenv.config({ path: join(__dirname, '../../.env') });
dotenv.config(); // fallback: .env no diretório atual (não sobrescreve o da raiz)

// ===================== INICIALIZAÇÃO =====================
const app = Fastify({ logger: true });
const prisma = new PrismaClient();

// Redis (opcional - pode não estar disponível em dev)
let redis = null;
try {
  redis = createRedisClient({ url: process.env.REDIS_URL || 'redis://localhost:6379', socket: { connectTimeout: 2000 } });
  redis.on('error', () => {}); // Silencia erros
  await Promise.race([
    redis.connect(),
    new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), 3000))
  ]).catch(() => {
    redis = null;
  });
  if (redis && !redis.isReady) redis = null;
} catch (err) {
  redis = null;
}

// MinIO (opcional) - MINIO_ENDPOINT pode vir como "localhost" ou "http://localhost:9000"
let minioClient = null;
try {
  const rawEndpoint = (process.env.MINIO_ENDPOINT || 'localhost').trim();
  const endpointUrl = new URL(rawEndpoint.includes('://') ? rawEndpoint : `http://${rawEndpoint}`);
  minioClient = new Minio.Client({
    endPoint: endpointUrl.hostname,
    port: endpointUrl.port
      ? Number(endpointUrl.port)
      : endpointUrl.protocol === 'https:'
        ? 443
        : 9000,
    useSSL: endpointUrl.protocol === 'https:',
    accessKey: process.env.MINIO_ROOT_USER || 'minioadmin',
    secretKey: process.env.MINIO_ROOT_PASSWORD || 'minioadmin'
  });
} catch (err) {
  console.warn('MinIO não disponível:', err.message);
}

// Configuração de autenticação
const JWT_SECRET = process.env.NEXTAUTH_SECRET || 'sua-chave-segura-aqui';

// ===================== PLUGINS =====================
await app.register(cors, { origin: true });
await app.register(websocket);

// ===================== ROTAS DE AUTH =====================

// POST /api/auth/login - Autenticação JWT
app.post('/api/auth/login', async (request, reply) => {
  const { email, password } = request.body;
  
  try {
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      return reply.code(401).send({ error: 'Credenciais inválidas' });
    }
    
    const validPassword = await bcrypt.compare(password, user.password);
    if (!validPassword) {
      return reply.code(401).send({ error: 'Credenciais inválidas' });
    }
    
    const token = jwt.sign(
      { userId: user.id, tenantId: user.tenantId, role: user.role },
      JWT_SECRET,
      { expiresIn: '1d' }
    );
    
    // Nome/chave da empresa - o layout do dashboard exibe user.tenantName
    const tenant = user.tenantId
      ? await prisma.tenant.findUnique({
          where: { id: user.tenantId },
          select: { name: true, key: true }
        })
      : null;
    
    // Salva token no Redis (se disponível)
    if (redis && redis.isReady) {
      try {
        await redis.set(`token:${user.id}`, token, { EX: 86400 });
      } catch (err) {
        console.warn('Redis set failed:', err.message);
      }
    }
    
    return {
      token,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        tenantId: user.tenantId,
        tenantName: tenant?.name || null,
        tenantKey: tenant?.key || null
      }
    };
  } catch (error) {
    console.error('Login error:', error);
    return reply.code(500).send({ error: 'Erro interno' });
  }
});

// Middleware de autenticação
function authenticate(request, reply, done) {
  const authHeader = request.headers.authorization;
  const token = authHeader && authHeader.split(' ')[1];
  
  if (!token) {
    return reply.code(401).send({ error: 'Token não fornecido' });
  }
  
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    request.user = decoded;
    done();
  } catch (error) {
    return reply.code(403).send({ error: 'Token inválido' });
  }
}

// Middleware de RBAC (Role-Based Access Control)
function requireRole(roles) {
  return (request, reply, done) => {
    if (!roles.includes(request.user.role)) {
      return reply.code(403).send({ error: 'Sem permissão para esta ação' });
    }
    done();
  };
}

// ===================== HELPERS DE ESCOPO =====================

// Super admin enxerga todas as empresas; os demais só a própria.
// Sem isso, `where: { tenantId: null }` (super admin) voltava sempre vazio.
function tenantScope(user) {
  return user.role === 'super_admin' ? {} : { tenantId: user.tenantId };
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Busca ticket aceitando o UUID interno OU o protocolo humano (2026-000001),
// sempre restrito ao tenant de quem faz a requisição (evita leitura entre empresas).
async function findTicket(user, ident, include) {
  if (!ident) return null;
  const where = UUID_RE.test(ident) ? { id: ident } : { protocol: ident };
  return prisma.ticket.findFirst({
    where: { ...where, ...tenantScope(user) },
    include,
  });
}

// ===================== ROTAS DE TENANT =====================

// GET /api/tenants - Lista todos os tenants (super_admin)
app.get('/api/tenants', { preHandler: [authenticate, requireRole(['super_admin'])] }, async (request, reply) => {
  const tenants = await prisma.tenant.findMany({
    include: { queues: true, tags: true, tickets: true }
  });
  return tenants;
});

// GET /api/tenants/:key - Detalhes do tenant
app.get('/api/tenants/:key', { preHandler: [authenticate, requireRole(['super_admin', 'gestor'])] }, async (request, reply) => {
  const { key } = request.params;
  const tenant = await prisma.tenant.findUnique({
    where: { key },
    include: { queues: true, tags: true, tickets: true, featureFlags: true }
  });
  if (!tenant) {
    return reply.code(404).send({ error: 'Tenant não encontrado' });
  }
  return tenant;
});

// ===================== ROTAS DE FILAS =====================

// GET /api/queues - Lista filas do tenant
app.get('/api/queues', { preHandler: [authenticate, requireRole(['super_admin', 'gestor', 'supervisor', 'atendente'])] }, async (request, reply) => {
  const queues = await prisma.tenantQueue.findMany({
    where: { ...tenantScope(request.user) },
    orderBy: { sortOrder: 'asc' }
  });
  return queues;
});

// POST /api/queues - Cria nova fila (gestor only)
app.post('/api/queues', { preHandler: [authenticate, requireRole(['super_admin', 'gestor'])] }, async (request, reply) => {
  const tenantId = request.user.tenantId;
  if (!tenantId) {
    return reply.code(400).send({ error: 'Super admin não tem empresa definida' });
  }
  const { name, color, workingHours } = request.body;
  
  const queue = await prisma.tenantQueue.create({
    data: {
      tenantId,
      name,
      color,
      workingHours,
      sortOrder: 0
    }
  });
  
  return reply.code(201).send(queue);
});

// PUT /api/queues/:id - Atualiza fila
app.put('/api/queues/:id', { preHandler: [authenticate, requireRole(['super_admin', 'gestor'])] }, async (request, reply) => {
  const { id } = request.params;
  const { name, color, workingHours } = request.body;
  
  const existing = await prisma.tenantQueue.findFirst({
    where: { id, ...tenantScope(request.user) }
  });
  if (!existing) {
    return reply.code(404).send({ error: 'Fila não encontrada' });
  }
  
  const queue = await prisma.tenantQueue.update({
    where: { id: existing.id },
    data: { name, color, workingHours }
  });
  
  return queue;
});

// DELETE /api/queues/:id - Remove fila
app.delete('/api/queues/:id', { preHandler: [authenticate, requireRole(['super_admin', 'gestor'])] }, async (request, reply) => {
  const { id } = request.params;
  
  const existing = await prisma.tenantQueue.findFirst({
    where: { id, ...tenantScope(request.user) }
  });
  if (!existing) {
    return reply.code(404).send({ error: 'Fila não encontrada' });
  }
  
  const inUse = await prisma.ticket.count({ where: { queueId: existing.id } });
  if (inUse > 0) {
    return reply.code(409).send({ error: `Fila em uso por ${inUse} ticket(s)` });
  }
  
  await prisma.tenantQueue.delete({ where: { id: existing.id } });
  return reply.code(204).send();
});

// ===================== ROTAS DE TAGS =====================

// GET /api/tags - Lista tags do tenant
app.get('/api/tags', { preHandler: [authenticate, requireRole(['super_admin', 'gestor', 'supervisor', 'atendente'])] }, async (request, reply) => {
  const tags = await prisma.tenantTag.findMany({
    where: { ...tenantScope(request.user) },
    orderBy: { sortOrder: 'asc' }
  });
  return tags;
});

// POST /api/tags - Cria nova tag (gestor only)
app.post('/api/tags', { preHandler: [authenticate, requireRole(['super_admin', 'gestor'])] }, async (request, reply) => {
  const tenantId = request.user.tenantId;
  if (!tenantId) {
    return reply.code(400).send({ error: 'Super admin não tem empresa definida' });
  }
  const { name, color } = request.body;
  
  const tag = await prisma.tenantTag.create({
    data: { tenantId, name, color, sortOrder: 0 }
  });
  
  return reply.code(201).send(tag);
});

// ===================== ROTAS DE TICKETS =====================

// GET /api/tickets - Lista tickets do tenant
app.get('/api/tickets', { preHandler: [authenticate, requireRole(['super_admin', 'gestor', 'supervisor', 'atendente'])] }, async (request, reply) => {
  const { queueId, status, assignedToId } = request.query;
  
  const where = { ...tenantScope(request.user) };
  if (queueId) where.queueId = queueId;
  if (status) where.status = status;
  if (assignedToId) where.assignedToId = assignedToId;
  
  const tickets = await prisma.ticket.findMany({
    where,
    include: {
      queue: true,
      assignedTo: true,
      messages: { orderBy: { createdAt: 'asc' } }
    },
    orderBy: { updatedAt: 'desc' }
  });
  
  return tickets;
});

// GET /api/tickets/:id - Detalhes do ticket (:id aceita UUID ou protocolo)
app.get('/api/tickets/:id', { preHandler: [authenticate, requireRole(['super_admin', 'gestor', 'supervisor', 'atendente'])] }, async (request, reply) => {
  const ticket = await findTicket(request.user, request.params.id, {
    queue: true,
    assignedTo: true,
    messages: { orderBy: { createdAt: 'asc' } },
    auditLogs: { orderBy: { createdAt: 'desc' } }
  });
  
  if (!ticket) {
    return reply.code(404).send({ error: 'Ticket não encontrado' });
  }
  
  return ticket;
});

// POST /api/tickets - Cria novo ticket
app.post('/api/tickets', { preHandler: [authenticate, requireRole(['super_admin', 'gestor', 'supervisor', 'atendente'])] }, async (request, reply) => {
  const tenantId = request.user.tenantId;
  if (!tenantId) {
    return reply.code(400).send({ error: 'Super admin não tem empresa definida' });
  }
  const { contactId, queueId, assignedToId, channelInstance, channelMode, tag, tagSource } = request.body;
  
  // Protocolo sequencial por tenant, gerado na MESMA transação do insert
  // (advisory lock impede colisão entre criações simultâneas)
  const ticket = await prisma.$transaction(async (tx) => {
    const protocol = await generateProtocol(tx, tenantId);
    return tx.ticket.create({
      data: {
        protocol,
        tenantId,
        contactId: contactId || null,
        queueId: queueId || null,
        assignedToId: assignedToId || null,
        channelInstance: channelInstance || 'manual',
        channelMode: channelMode || 'text',
        tag: tag || 'Dúvida Geral',
        tagSource: tagSource || 'IA',
        status: 'TRIAGING',
        waitingSince: new Date()
      }
    });
  });
  
  // Gera log de auditoria
  await prisma.ticketAuditLog.create({
    data: {
      tenantId,
      ticketId: ticket.id,
      actorUserId: request.user.userId,
      actorRole: request.user.role,
      action: 'ticket_created',
      oldValue: null,
      newValue: null,
      description: `Ticket criado por ${request.user.role}`
    }
  });
  
  return reply.code(201).send(ticket);
});

// PATCH /api/tickets/:id - Atualiza ticket (:id aceita UUID ou protocolo)
app.patch('/api/tickets/:id', { preHandler: [authenticate, requireRole(['super_admin', 'gestor', 'supervisor', 'atendente'])] }, async (request, reply) => {
  const { status, queueId, assignedToId, tag, tagSource } = request.body;
  
  // Busca o ticket atual para comparação (já restrito ao tenant)
  const ticket = await findTicket(request.user, request.params.id);
  if (!ticket) {
    return reply.code(404).send({ error: 'Ticket não encontrado' });
  }
  
  const updateData = {};
  if (status) updateData.status = status;
  if (queueId) updateData.queueId = queueId;
  if (assignedToId) updateData.assignedToId = assignedToId;
  if (tag) updateData.tag = tag;
  if (tagSource) updateData.tagSource = tagSource;
  
  const updatedTicket = await prisma.ticket.update({
    where: { id: ticket.id },
    data: updateData
  });
  
  // Gera log de auditoria para cada alteração
  const auditLogs = [];
  
  if (status && status !== ticket.status) {
    auditLogs.push({
      tenantId: ticket.tenantId,
      ticketId: ticket.id,
      actorUserId: request.user.userId,
      actorRole: request.user.role,
      action: 'status_change',
      oldValue: ticket.status,
      newValue: status,
      description: `Status alterado de ${ticket.status} para ${status}`
    });
  }
  
  if (tag && tag !== ticket.tag) {
    auditLogs.push({
      tenantId: ticket.tenantId,
      ticketId: ticket.id,
      actorUserId: request.user.userId,
      actorRole: request.user.role,
      action: 'tag_change',
      oldValue: ticket.tag,
      newValue: tag,
      description: `Etiqueta alterada de ${ticket.tag} para ${tag}`
    });
  }
  
  if (queueId && queueId !== ticket.queueId) {
    auditLogs.push({
      tenantId: ticket.tenantId,
      ticketId: ticket.id,
      actorUserId: request.user.userId,
      actorRole: request.user.role,
      action: 'queue_change',
      oldValue: ticket.queueId,
      newValue: queueId,
      description: `Fila alterada`
    });
  }
  
  if (auditLogs.length > 0) {
    await prisma.ticketAuditLog.createMany({ data: auditLogs });
  }
  
  return updatedTicket;
});

// ===================== ROTAS DE MENSAGENS =====================

// GET /api/tickets/:id/messages - Lista mensagens do ticket (:id aceita UUID ou protocolo)
app.get('/api/tickets/:id/messages', { preHandler: [authenticate, requireRole(['super_admin', 'gestor', 'supervisor', 'atendente'])] }, async (request, reply) => {
  const ticket = await findTicket(request.user, request.params.id);
  if (!ticket) {
    return reply.code(404).send({ error: 'Ticket não encontrado' });
  }
  
  const messages = await prisma.message.findMany({
    where: { tenantId: ticket.tenantId, ticketId: ticket.id },
    orderBy: { createdAt: 'asc' }
  });
  
  return messages;
});

// POST /api/tickets/:id/messages - Cria nova mensagem (:id aceita UUID ou protocolo)
app.post('/api/tickets/:id/messages', { preHandler: [authenticate, requireRole(['super_admin', 'gestor', 'supervisor', 'atendente'])] }, async (request, reply) => {
  const ticket = await findTicket(request.user, request.params.id);
  if (!ticket) {
    return reply.code(404).send({ error: 'Ticket não encontrado' });
  }
  
  const { from, type, text, duration, transcription, src, ttsEngine, ttsVoice, audioFormat } = request.body;
  
  const message = await prisma.message.create({
    data: {
      tenantId: ticket.tenantId,
      ticketId: ticket.id,
      from: from || 'agent',
      type: type || 'text',
      text,
      duration,
      transcription,
      src,
      ttsEngine,
      ttsVoice,
      audioFormat
    }
  });
  
  // Mantém a fila ordenada por atividade recente
  await prisma.ticket.update({
    where: { id: ticket.id },
    data: { updatedAt: new Date() }
  });
  
  return reply.code(201).send(message);
});

// ===================== ROTAS DE AUDITORIA =====================

// GET /api/audit - Lista logs de auditoria (gestor + supervisor)
app.get('/api/audit', { preHandler: [authenticate, requireRole(['super_admin', 'gestor', 'supervisor'])] }, async (request, reply) => {
  const { ticketId, actorRole } = request.query;
  
  const where = { ...tenantScope(request.user) };
  if (actorRole) where.actorRole = actorRole;
  
  // ticketId pode vir como UUID ou como protocolo (2026-000001)
  if (ticketId) {
    const ticket = await findTicket(request.user, ticketId);
    if (!ticket) return [];
    where.ticketId = ticket.id;
  }
  
  const logs = await prisma.ticketAuditLog.findMany({
    where,
    include: { actorUser: true },
    orderBy: { createdAt: 'desc' },
    take: 100
  });
  
  return logs;
});

// ===================== ROTAS DE ÁUDIO =====================

// Importar serviços de áudio
import { transcribeAudio, textToSpeech, mirrorAudioPipeline } from './src/services/audio-pipeline.js';
import { sendText, sendAudio, sendMirroredAudio, formatPhoneNumber, parseWebhookMessage } from './src/services/evolution-client.js';
import { generateProtocol } from './src/services/protocol-generator.js';

// POST /api/audio/transcribe - Transcreve áudio usando Whisper
app.post('/api/audio/transcribe', { preHandler: [authenticate, requireRole(['super_admin', 'gestor', 'supervisor', 'atendente'])] }, async (request, reply) => {
  try {
    const { audio } = request.body;
    
    if (!audio) {
      return reply.code(400).send({ error: 'Áudio não fornecido' });
    }
    
    const transcription = await transcribeAudio(audio, 'audio.ogg');
    
    return { transcription };
  } catch (error) {
    console.error('Transcribe error:', error);
    return reply.code(500).send({ error: 'Falha ao transcrever áudio' });
  }
});

// POST /api/audio/tts - Gera áudio a partir de texto (TTS)
app.post('/api/audio/tts', { preHandler: [authenticate, requireRole(['super_admin', 'gestor', 'supervisor', 'atendente'])] }, async (request, reply) => {
  try {
    const { text, engine, voice } = request.body;
    
    if (!text) {
      return reply.code(400).send({ error: 'Texto não fornecido' });
    }
    
    const audioBuffer = await textToSpeech(text, engine || 'openai', voice);
    
    // Retorna como base64
    return { 
      audio: audioBuffer.toString('base64'),
      format: 'ogg',
      duration: Math.ceil(text.length / 2.5)
    };
  } catch (error) {
    console.error('TTS error:', error);
    return reply.code(500).send({ error: 'Falha ao gerar áudio' });
  }
});

// POST /api/audio/mirror - Pipeline completo: áudio-in → áudio-out (espelhamento)
app.post('/api/audio/mirror', { preHandler: [authenticate, requireRole(['super_admin', 'gestor', 'supervisor', 'atendente'])] }, async (request, reply) => {
  try {
    const { audio, tenantKey, clientName } = request.body;
    
    if (!audio) {
      return reply.code(400).send({ error: 'Áudio não fornecido' });
    }
    
    const result = await mirrorAudioPipeline(audio, tenantKey || 'default', clientName || 'cliente');
    
    return {
      transcription: result.transcription,
      responseText: result.responseText,
      audio: result.audioBuffer.toString('base64'),
      duration: result.duration,
      format: result.format
    };
  } catch (error) {
    console.error('Mirror audio error:', error);
    return reply.code(500).send({ error: 'Falha ao processar áudio' });
  }
});

// POST /api/audio/send - Envia áudio via WhatsApp
app.post('/api/audio/send', { preHandler: [authenticate, requireRole(['super_admin', 'gestor', 'supervisor', 'atendente'])] }, async (request, reply) => {
  try {
    const { instanceName, number, audio, format } = request.body;
    
    if (!instanceName || !number || !audio) {
      return reply.code(400).send({ error: 'Parâmetros obrigatórios: instanceName, number, audio' });
    }
    
    const formattedNumber = formatPhoneNumber(number);
    
    // Se audio for base64, envia direto
    const audioData = format === 'base64' ? `data:audio/ogg;base64,${audio}` : audio;
    
    const result = await sendAudio(instanceName, formattedNumber, audioData);
    
    return { success: true, result };
  } catch (error) {
    console.error('Send audio error:', error);
    return reply.code(500).send({ error: 'Falha ao enviar áudio' });
  }
});

// ===================== ROTAS DE EVOLUTION API =====================

// POST /api/webhook/evolution - Webhook Evolution API (recebe mensagens do WhatsApp)
app.post('/api/webhook/evolution', async (request, reply) => {
  try {
    const parsed = parseWebhookMessage(request.body);
    
    if (!parsed) {
      return reply.code(200).send({ ok: true });
    }
    
    const { from, message, type, src, duration, instance } = parsed;
    let transcription = '';
    
    // Se for áudio, processa pipeline de espelhamento
    if (type === 'audio' && src) {
      try {
        // TODO: Download do áudio do WhatsApp (precisa de auth)
        // Por enquanto, retorna placeholder
        transcription = '[Áudio recebido - processando]';
        
        // TODO: Pipeline completo quando tiver acesso ao áudio
        // const audioBuffer = await downloadWhatsAppAudio(src);
        // const result = await mirrorAudioPipeline(audioBuffer, tenantKey, clientName);
        // await sendMirroredAudio(instance, from, result.audioBuffer);
      } catch (error) {
        console.error('Audio processing error:', error);
      }
    }
    
    // O tenant é resolvido SOMENTE pela instância cadastrada. Nunca pelo corpo
    // da requisição: senão qualquer um injetaria mensagens em outra empresa.
    const instanceName = typeof instance === 'string' && instance.trim() ? instance.trim() : null;
    const whatsappInstance = instanceName
      ? await prisma.whatsAppInstance.findFirst({ where: { name: instanceName } })
      : null;
    const tenantId = whatsappInstance?.tenantId || process.env.TENANT_ID || null;
    
    if (!tenantId) {
      console.warn(`Webhook ignorado: instância "${instanceName}" não cadastrada`);
      return reply.code(200).send({ ok: true, ignored: true });
    }
    
    // Busca ou cria ticket - sempre dentro do tenant da instância
    let ticket = await prisma.ticket.findFirst({
      where: {
        tenantId,
        contactId: from,
        status: { in: ['TRIAGING', 'WAITING', 'IN_PROGRESS'] }
      },
      orderBy: { updatedAt: 'desc' }
    });
    
    if (!ticket) {
      // Classificação IA (se habilitado)
      let tag = 'Dúvida Geral';
      let queue = null;
      let aiSummary = null;
      
      try {
        const tenant = await prisma.tenant.findUnique({
          where: { id: tenantId },
          select: { key: true }
        });
        
        // Importar serviço de triagem (dinâmico: lê as chaves de IA depois do dotenv)
        const { classifyIntent } = await import('./src/services/ai-triage.js');
        const classification = await classifyIntent(tenant?.key || 'default', message, type);
        
        tag = classification.tag;
        aiSummary = classification.summary;
        
        // Busca fila pelo nome
        queue = await prisma.tenantQueue.findFirst({
          where: { tenantId, name: classification.queue }
        });
      } catch (error) {
        console.warn('AI classification failed:', error.message);
      }
      
      // Protocolo sequencial na mesma transação do insert (sem colisão)
      ticket = await prisma.$transaction(async (tx) => {
        const protocol = await generateProtocol(tx, tenantId);
        return tx.ticket.create({
          data: {
            protocol,
            tenantId,
            contactId: from,
            queueId: queue?.id || null,
            channelInstance: instanceName || 'whatsapp',
            channelMode: type,
            aiSummary,
            tag,
            tagSource: 'IA',
            status: 'TRIAGING',
            waitingSince: new Date()
          }
        });
      });
      
      // Log de auditoria
      await prisma.ticketAuditLog.create({
        data: {
          tenantId,
          ticketId: ticket.id,
          actorRole: 'ia',
          action: 'ticket_created',
          oldValue: null,
          newValue: tag,
          description: `Ticket criado via WhatsApp. IA sugeriu etiqueta "${tag}"${queue ? ` e fila "${queue.name}"` : ''}`
        }
      });
      
      // TODO: Enviar confirmação automática ao cliente
      // await sendText(instance, from, `Olá! Recebi sua mensagem. Protocolo: #${ticket.protocol}`);
    }
    
    // Salva mensagem
    const messageRecord = await prisma.message.create({
      data: {
        tenantId: ticket.tenantId,
        ticketId: ticket.id,
        from: 'client',
        type,
        text: message || transcription,
        duration,
        transcription: type === 'audio' ? transcription : null,
        src
      }
    });
    
    // Atualiza timestamp do ticket
    await prisma.ticket.update({
      where: { id: ticket.id },
      data: { updatedAt: new Date() }
    });
    
    return reply.code(200).send({ 
      ok: true, 
      ticketId: ticket.id,
      protocol: ticket.protocol,
      messageId: messageRecord.id 
    });
    
  } catch (error) {
    console.error('Evolution webhook error:', error);
    return reply.code(500).send({ error: 'Erro interno' });
  }
});

// GET /api/whatsapp/instances - Lista instâncias do tenant
app.get('/api/whatsapp/instances', { preHandler: [authenticate, requireRole(['super_admin', 'gestor', 'supervisor'])] }, async (request, reply) => {
  const instances = await prisma.whatsAppInstance.findMany({
    where: { ...tenantScope(request.user) },
    orderBy: { createdAt: 'desc' }
  });
  
  return instances;
});

// GET /api/whatsapp/instances/:id/status - Verifica status da conexão
app.get('/api/whatsapp/instances/:id/status', { preHandler: [authenticate, requireRole(['super_admin', 'gestor', 'supervisor'])] }, async (request, reply) => {
  const { id } = request.params;
  
  try {
    const dbInstance = await prisma.whatsAppInstance.findFirst({
      where: { id, ...tenantScope(request.user) }
    });
    
    if (!dbInstance) {
      return reply.code(404).send({ error: 'Instância não encontrada' });
    }
    
    const { getConnectionState } = await import('./src/services/evolution-client.js');
    
    let status = 'DISCONNECTED';
    let phone = null;
    
    try {
      const state = await getConnectionState(dbInstance.name);
      status = state?.instance?.state === 'open' ? 'CONNECTED' : 'DISCONNECTED';
      phone = state?.instance?.wid?.user || null;
    } catch (error) {
      // Evolution API offline
    }
    
    // Atualiza no banco
    await prisma.whatsAppInstance.update({
      where: { id: dbInstance.id },
      data: { status, phone, updatedAt: new Date() }
    });
    
    return { status, phone, instance: dbInstance.name };
  } catch (error) {
    console.error('Status error:', error);
    return reply.code(500).send({ error: 'Erro ao verificar status' });
  }
});

// POST /api/whatsapp/instances - Cria instância WhatsApp
app.post('/api/whatsapp/instances', { preHandler: [authenticate, requireRole(['super_admin', 'gestor'])] }, async (request, reply) => {
  const tenantId = request.user.tenantId;
  if (!tenantId) {
    return reply.code(400).send({ error: 'Super admin não tem empresa definida' });
  }
  const { name, integration } = request.body;
  
  if (!name || !String(name).trim()) {
    return reply.code(400).send({ error: 'Nome da instância é obrigatório' });
  }
  
  const instance = await prisma.whatsAppInstance.create({
    data: {
      tenantId,
      name: String(name).trim(),
      integration: integration || 'BAILEYS',
      status: 'DISCONNECTED'
    }
  });
  
  return reply.code(201).send(instance);
});

// POST /api/whatsapp/instances/:id/connect - Conecta instância
app.post('/api/whatsapp/instances/:id/connect', { preHandler: [authenticate, requireRole(['super_admin', 'gestor'])] }, async (request, reply) => {
  const { id } = request.params;
  
  try {
    // Busca instância no banco (restrita ao tenant)
    const dbInstance = await prisma.whatsAppInstance.findFirst({
      where: { id, ...tenantScope(request.user) }
    });
    
    if (!dbInstance) {
      return reply.code(404).send({ error: 'Instância não encontrada' });
    }
    
    // Importar Evolution Client
    const { connectInstance, getConnectionState } = await import('./src/services/evolution-client.js');
    
    // Tenta conectar via Evolution API
    let qrCode = null;
    let status = 'QR_PENDING';
    
    try {
      const connectResult = await connectInstance(dbInstance.name);
      qrCode = connectResult.base64 || null;
      
      // Verifica status após tentativa de conexão
      const state = await getConnectionState(dbInstance.name);
      if (state?.instance?.state === 'open') {
        status = 'CONNECTED';
        qrCode = null;
      }
    } catch (error) {
      // Evolution API pode não estar rodando - continua em modo simulado
      console.warn('Evolution API not available:', error.message);
      status = 'QR_PENDING';
    }
    
    // Atualiza no banco
    const instance = await prisma.whatsAppInstance.update({
      where: { id: dbInstance.id },
      data: { 
        status,
        qrCode,
        updatedAt: new Date()
      }
    });
    
    return instance;
  } catch (error) {
    console.error('Connect instance error:', error);
    return reply.code(500).send({ error: 'Erro ao conectar instância' });
  }
});

// ===================== ROTAS DE REPORTS =====================

// GET /api/reports/tickets-by-status - Tickets por status
app.get('/api/reports/tickets-by-status', { preHandler: [authenticate, requireRole(['super_admin', 'gestor', 'supervisor'])] }, async (request, reply) => {
  const { startDate, endDate } = request.query;
  
  const where = { ...tenantScope(request.user) };
  if (startDate && endDate) {
    where.openedAt = {
      gte: new Date(startDate),
      lte: new Date(endDate)
    };
  }
  
  const tickets = await prisma.ticket.findMany({
    where,
    select: { status: true }
  });
  
  const summary = {
    TRIAGING: 0,
    WAITING: 0,
    IN_PROGRESS: 0,
    RESOLVED: 0,
    CLOSED: 0
  };
  
  tickets.forEach(t => {
    summary[t.status] = (summary[t.status] || 0) + 1;
  });
  
  return summary;
});

// GET /api/reports/tickets-by-queue - Tickets por fila
app.get('/api/reports/tickets-by-queue', { preHandler: [authenticate, requireRole(['super_admin', 'gestor', 'supervisor'])] }, async (request, reply) => {
  const queues = await prisma.tenantQueue.findMany({
    where: { ...tenantScope(request.user) },
    include: {
      tickets: {
        select: { status: true }
      }
    }
  });
  
  return queues.map(q => ({
    queueId: q.id,
    queueName: q.name,
    color: q.color,
    total: q.tickets.length,
    byStatus: q.tickets.reduce((acc, t) => {
      acc[t.status] = (acc[t.status] || 0) + 1;
      return acc;
    }, {})
  }));
});

// GET /api/reports/tickets-by-tag - Tickets por etiqueta
app.get('/api/reports/tickets-by-tag', { preHandler: [authenticate, requireRole(['super_admin', 'gestor', 'supervisor'])] }, async (request, reply) => {
  const { startDate, endDate } = request.query;
  
  const where = { ...tenantScope(request.user) };
  if (startDate && endDate) {
    where.openedAt = {
      gte: new Date(startDate),
      lte: new Date(endDate)
    };
  }
  
  const tickets = await prisma.ticket.findMany({
    where,
    select: { tag: true }
  });
  
  const summary = {};
  tickets.forEach(t => {
    summary[t.tag] = (summary[t.tag] || 0) + 1;
  });
  
  return summary;
});

// ===================== ROTAS DE CONFIGURAÇÕES =====================

// GET /api/feature-flags - Lista feature flags do tenant
app.get('/api/feature-flags', { preHandler: [authenticate, requireRole(['super_admin', 'gestor'])] }, async (request, reply) => {
  const flags = await prisma.tenantFeatureFlag.findMany({
    where: { ...tenantScope(request.user) }
  });
  
  return flags;
});

// POST /api/feature-flags - Atualiza feature flag
app.post('/api/feature-flags', { preHandler: [authenticate, requireRole(['super_admin', 'gestor'])] }, async (request, reply) => {
  const tenantId = request.user.tenantId;
  if (!tenantId) {
    return reply.code(400).send({ error: 'Super admin não tem empresa definida' });
  }
  const { key, value, reason } = request.body;
  
  if (!key) {
    return reply.code(400).send({ error: 'Chave da flag é obrigatória' });
  }
  
  const flag = await prisma.tenantFeatureFlag.upsert({
    where: {
      tenantId_key: { tenantId, key }
    },
    update: {
      value,
      reason,
      activatedAt: value ? new Date() : null,
      deactivatedAt: value ? null : new Date(),
      activatedBy: value ? request.user.userId : null,
      deactivatedBy: value ? null : request.user.userId
    },
    create: {
      tenantId,
      key,
      value,
      reason,
      activatedAt: value ? new Date() : null,
      activatedBy: value ? request.user.userId : null
    }
  });
  
  return flag;
});

// ===================== SIMULAÇÃO (ambiente de teste) =====================

// POST /api/simulate - Simula uma mensagem de cliente: tria com IA e abre
// um ticket REAL no banco (o simulador do front não pode inventar protocolo).
app.post('/api/simulate', { preHandler: [authenticate, requireRole(['super_admin', 'gestor', 'supervisor', 'atendente'])] }, async (request, reply) => {
  const tenantId = request.user.tenantId;
  if (!tenantId) {
    return reply.code(400).send({ error: 'Super admin não tem empresa definida para simular' });
  }
  
  const { message, mode, clientName } = request.body || {};
  const text = String(message || '').trim();
  if (!text) {
    return reply.code(400).send({ error: 'Mensagem não fornecida' });
  }
  
  const channelMode = mode === 'audio' ? 'audio' : 'text';
  
  // Triagem fora da transação: pode consultar a rede
  let tag = 'Dúvida Geral';
  let queue = null;
  let queueName = null;
  let aiSummary = null;
  
  try {
    const tenant = await prisma.tenant.findUnique({
      where: { id: tenantId },
      select: { key: true }
    });
    const { classifyIntent } = await import('./src/services/ai-triage.js');
    const classification = await classifyIntent(tenant?.key || 'default', text, channelMode);
    
    tag = classification.tag;
    aiSummary = classification.summary;
    queueName = classification.queue || null;
    
    queue = await prisma.tenantQueue.findFirst({
      where: { tenantId, name: classification.queue }
    });
    if (queue) queueName = queue.name;
  } catch (error) {
    console.warn('AI classification failed:', error.message);
  }
  
  const contactId = String(clientName || '').trim() || 'Cliente simulado';
  
  // Ticket + primeira mensagem na mesma transação, com protocolo sem colisão
  const ticket = await prisma.$transaction(async (tx) => {
    const protocol = await generateProtocol(tx, tenantId);
    const created = await tx.ticket.create({
      data: {
        protocol,
        tenantId,
        contactId,
        queueId: queue?.id || null,
        channelInstance: 'simulador',
        channelMode,
        aiSummary,
        tag,
        tagSource: 'IA',
        status: 'TRIAGING',
        waitingSince: new Date()
      }
    });
    
    await tx.message.create({
      data: {
        tenantId,
        ticketId: created.id,
        from: 'client',
        type: channelMode,
        text,
        transcription: channelMode === 'audio' ? text : null,
        duration: channelMode === 'audio' ? '0:08' : null
      }
    });
    
    return created;
  });
  
  await prisma.ticketAuditLog.create({
    data: {
      tenantId,
      ticketId: ticket.id,
      actorUserId: request.user.userId,
      actorRole: request.user.role,
      action: 'ticket_created',
      oldValue: null,
      newValue: tag,
      description: `Ticket criado pelo simulador. IA sugeriu etiqueta "${tag}"${queueName ? ` e fila "${queueName}"` : ''}`
    }
  });
  
  return reply.code(201).send({
    id: ticket.id,
    protocol: ticket.protocol,
    tag: ticket.tag,
    queue: queueName,
    summary: aiSummary || 'Mensagem recebida e classificada pela triagem.',
    contactId: ticket.contactId
  });
});

// ===================== SERVIDOR =====================
app.listen({ port: process.env.API_PORT || 3001, host: '0.0.0.0' }, (err) => {
  if (err) {
    console.error(err);
    process.exit(1);
  }
  console.log(`API server running on port ${process.env.API_PORT || 3001}`);
});