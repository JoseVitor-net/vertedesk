// packages/api/src/services/evolution-client.js
// Cliente para Evolution API v2 - envio de mensagens WhatsApp
// Usa Baileys (open source) via Evolution API

import axios from 'axios';

const EVOLUTION_CONFIG = {
  baseUrl: process.env.EVOLUTION_API_URL || 'http://localhost:8080',
  apiKey: process.env.EVOLUTION_API_KEY || 'api-chave-segura-mude',
  headers: {
    'apikey': process.env.EVOLUTION_API_KEY || 'api-chave-segura-mude',
    'Content-Type': 'application/json'
  }
};

/**
 * Cria instância WhatsApp
 * @param {string} instanceName - Nome da instância (ex: 'cartorio-whatsapp')
 * @param {string} integration - Integração ('BAILEYS' ou 'WEBJS')
 * @returns {Promise<object>} - Dados da instância criada
 */
export async function createInstance(instanceName, integration = 'BAILEYS') {
  try {
    const response = await axios.post(`${EVOLUTION_CONFIG.baseUrl}/instance/create`, {
      instanceName,
      integration,
      qrcode: true,
      alwaysOnline: true,
      webhooks: {
        byEvents: false,
        events: [
          'MESSAGES_UPSERT',
          'MESSAGES_UPDATE',
          'CONNECTION_UPDATE',
          'QRCODE_UPDATED'
        ]
      }
    }, { headers: EVOLUTION_CONFIG.headers });
    
    return response.data;
  } catch (error) {
    console.error('[Evolution] Create instance failed:', error.response?.data || error.message);
    throw error;
  }
}

/**
 * Conecta instância (retorna QR code)
 * @param {string} instanceName - Nome da instância
 * @returns {Promise<object>} - QR code base64
 */
export async function connectInstance(instanceName) {
  try {
    const response = await axios.get(
      `${EVOLUTION_CONFIG.baseUrl}/instance/connect/${instanceName}`,
      { headers: EVOLUTION_CONFIG.headers }
    );
    
    return response.data;
  } catch (error) {
    console.error('[Evolution] Connect failed:', error.response?.data || error.message);
    throw error;
  }
}

/**
 * Verifica status da instância
 * @param {string} instanceName - Nome da instância
 * @returns {Promise<object>} - Status da conexão
 */
export async function getConnectionState(instanceName) {
  try {
    const response = await axios.get(
      `${EVOLUTION_CONFIG.baseUrl}/instance/connectionState/${instanceName}`,
      { headers: EVOLUTION_CONFIG.headers }
    );
    
    return response.data;
  } catch (error) {
    console.error('[Evolution] Connection state failed:', error.response?.data || error.message);
    throw error;
  }
}

/**
 * Envia mensagem de texto
 * @param {string} instanceName - Nome da instância
 * @param {string} number - Número do destinatário (formato: 5566999999999)
 * @param {string} text - Texto da mensagem
 * @returns {Promise<object>} - Resultado do envio
 */
export async function sendText(instanceName, number, text) {
  try {
    const response = await axios.post(`${EVOLUTION_CONFIG.baseUrl}/message/sendText/${instanceName}`, {
      number,
      text,
      delay: 1200
    }, { headers: EVOLUTION_CONFIG.headers });
    
    return response.data;
  } catch (error) {
    console.error('[Evolution] Send text failed:', error.response?.data || error.message);
    throw error;
  }
}

/**
 * Envia mídia (imagem, áudio, documento)
 * @param {string} instanceName - Nome da instância
 * @param {string} number - Número do destinatário
 * @param {string} media - URL ou base64 da mídia
 * @param {string} type - Tipo ('image', 'audio', 'document')
 * @param {string} caption - Legenda (opcional)
 * @returns {Promise<object>} - Resultado do envio
 */
export async function sendMedia(instanceName, number, media, type = 'image', caption = '') {
  try {
    const response = await axios.post(`${EVOLUTION_CONFIG.baseUrl}/message/sendMedia/${instanceName}`, {
      number,
      mediatype: type,
      media,
      caption,
      delay: 1200
    }, { headers: EVOLUTION_CONFIG.headers });
    
    return response.data;
  } catch (error) {
    console.error('[Evolution] Send media failed:', error.response?.data || error.message);
    throw error;
  }
}

/**
 * Envia áudio (voz gravada)
 * @param {string} instanceName - Nome da instância
 * @param {string} number - Número do destinatário
 * @param {string} audio - URL ou base64 do áudio (.ogg opus)
 * @returns {Promise<object>} - Resultado do envio
 */
export async function sendAudio(instanceName, number, audio) {
  try {
    const response = await axios.post(`${EVOLUTION_CONFIG.baseUrl}/message/sendMedia/${instanceName}`, {
      number,
      mediatype: 'audio',
      media: audio,
      mimetype: 'audio/ogg; codecs=opus',
      delay: 1200
    }, { headers: EVOLUTION_CONFIG.headers });
    
    return response.data;
  } catch (error) {
    console.error('[Evolution] Send audio failed:', error.response?.data || error.message);
    throw error;
  }
}

/**
 * Envia resposta em áudio espelhado
 * @param {string} instanceName - Nome da instância
 * @param {string} number - Número do destinatário
 * @param {Buffer} audioBuffer - Buffer do áudio gerado por TTS
 * @returns {Promise<object>} - Resultado do envio
 */
export async function sendMirroredAudio(instanceName, number, audioBuffer) {
  try {
    // Converte buffer para base64
    const audioBase64 = audioBuffer.toString('base64');
    
    const response = await axios.post(`${EVOLUTION_CONFIG.baseUrl}/message/sendMedia/${instanceName}`, {
      number,
      mediatype: 'audio',
      media: `data:audio/ogg;base64,${audioBase64}`,
      mimetype: 'audio/ogg; codecs=opus',
      delay: 1200
    }, { headers: EVOLUTION_CONFIG.headers });
    
    return response.data;
  } catch (error) {
    console.error('[Evolution] Send mirrored audio failed:', error.response?.data || error.message);
    throw error;
  }
}

/**
 * Registra webhook para receber mensagens
 * @param {string} instanceName - Nome da instância
 * @param {string} webhookUrl - URL do webhook
 * @returns {Promise<object>} - Resultado do registro
 */
export async function setWebhook(instanceName, webhookUrl) {
  try {
    const response = await axios.post(`${EVOLUTION_CONFIG.baseUrl}/webhook/set/${instanceName}`, {
      webhook: {
        enabled: true,
        url: webhookUrl,
        events: [
          'MESSAGES_UPSERT',
          'MESSAGES_UPDATE',
          'CONNECTION_UPDATE'
        ],
        webhookByEvents: false
      }
    }, { headers: EVOLUTION_CONFIG.headers });
    
    return response.data;
  } catch (error) {
    console.error('[Evolution] Set webhook failed:', error.response?.data || error.message);
    throw error;
  }
}

/**
 * Deleta instância
 * @param {string} instanceName - Nome da instância
 * @returns {Promise<object>} - Resultado
 */
export async function deleteInstance(instanceName) {
  try {
    const response = await axios.delete(
      `${EVOLUTION_CONFIG.baseUrl}/instance/delete/${instanceName}`,
      { headers: EVOLUTION_CONFIG.headers }
    );
    
    return response.data;
  } catch (error) {
    console.error('[Evolution] Delete instance failed:', error.response?.data || error.message);
    throw error;
  }
}

/**
 * Lista todas as instâncias
 * @returns {Promise<object>} - Lista de instâncias
 */
export async function listInstances() {
  try {
    const response = await axios.get(
      `${EVOLUTION_CONFIG.baseUrl}/instance/fetchInstances`,
      { headers: EVOLUTION_CONFIG.headers }
    );
    
    return response.data;
  } catch (error) {
    console.error('[Evolution] List instances failed:', error.response?.data || error.message);
    throw error;
  }
}

/**
 * Formata número para Evolution API (remove espaços, parênteses, etc)
 * @param {string} phone - Número de telefone
 * @returns {string} - Número formatado
 */
export function formatPhoneNumber(phone) {
  return phone.replace(/\D/g, '');
}

/**
 * Extrai dados do webhook MESSAGES_UPSERT
 * @param {object} webhookData - Dados recebidos do webhook
 * @returns {object|null} - { from, message, type, timestamp } ou null se não for mensagem
 */
export function parseWebhookMessage(webhookData) {
  if (webhookData.event !== 'MESSAGES_UPSERT') {
    return null;
  }
  
  const message = webhookData.data[0];
  
  if (!message || message.fromMe) {
    return null; // Ignora mensagens enviadas por nós
  }
  
  const msgContent = message.message;
  const from = message.key.remoteJid;
  const timestamp = message.messageTimestamp;
  
  // Determina tipo e conteúdo
  let type = 'text';
  let text = '';
  let src = '';
  let duration = '';
  
  if (msgContent.conversation) {
    text = msgContent.conversation;
  } else if (msgContent.extendedTextMessage) {
    text = msgContent.extendedTextMessage.text;
  } else if (msgContent.imageMessage) {
    type = 'image';
    src = msgContent.imageMessage.url;
    text = msgContent.imageMessage.caption || '';
  } else if (msgContent.audioMessage) {
    type = 'audio';
    src = msgContent.audioMessage.url;
    duration = msgContent.audioMessage.duration || '';
  } else if (msgContent.videoMessage) {
    type = 'video';
    src = msgContent.videoMessage.url;
    text = msgContent.videoMessage.caption || '';
  } else if (msgContent.documentMessage) {
    type = 'document';
    src = msgContent.documentMessage.url;
    text = msgContent.documentMessage.fileName || '';
  } else {
    return null;
  }
  
  return {
    from: formatPhoneNumber(from),
    message: text,
    type,
    src,
    duration,
    timestamp,
    instance: webhookData.instance
  };
}