// packages/api/src/services/audio-pipeline.js
// Pipeline de áudio completo: Download → Whisper STT → LLM → TTS → Upload
// Espelhamento automático: áudio-in → áudio-out (.ogg opus)

import axios from 'axios';
import fs from 'fs';
import path from 'path';
import { exec } from 'child_process';
import { promisify } from 'util';

const execAsync = promisify(exec);

// Configuração de TTS engines
const TTS_ENGINES = {
  openai: {
    url: 'https://api.openai.com/v1/audio/speech',
    model: 'tts-1',
    voice: 'alloy',
    speed: 1.0,
    format: 'opus',
    headers: {
      'Authorization': `Bearer ${process.env.OPENAI_API_KEY}`,
      'Content-Type': 'application/json'
    }
  },
  elevenlabs: {
    url: 'https://api.elevenlabs.io/v1/text-to-speech',
    voice: 'pNInz6obpgDQGcFmaJgB', // Adam
    headers: {
      'xi-api-key': process.env.ELEVENLABS_API_KEY,
      'Content-Type': 'application/json'
    }
  }
};

// Configuração Whisper
const WHISPER_CONFIG = {
  url: 'https://api.openai.com/v1/audio/transcriptions',
  model: 'whisper-1',
  language: 'pt',
  headers: {
    'Authorization': `Bearer ${process.env.OPENAI_API_KEY}`
  }
};

/**
 * Transcreve áudio usando Whisper
 * @param {string|Buffer} audio - Arquivo de áudio ou buffer
 * @param {string} filename - Nome do arquivo (para multipart)
 * @returns {Promise<string>} - Transcrição do áudio
 */
export async function transcribeAudio(audio, filename = 'audio.ogg') {
  try {
    // Formata como multipart/form-data
    const formData = new FormData();
    
    if (Buffer.isBuffer(audio)) {
      formData.append('file', new Blob([audio]), filename);
    } else {
      formData.append('file', new Blob([audio]), filename);
    }
    
    formData.append('model', WHISPER_CONFIG.model);
    formData.append('language', WHISPER_CONFIG.language);
    
    const response = await axios.post(WHISPER_CONFIG.url, formData, {
      headers: WHISPER_CONFIG.headers,
      maxContentLength: Infinity,
      maxBodyLength: Infinity
    });
    
    return response.data.text;
  } catch (error) {
    console.error('Whisper transcription failed:', error.response?.data || error.message);
    throw error;
  }
}

/**
 * Gera resposta em áudio usando TTS
 * @param {string} text - Texto para converter em áudio
 * @param {string} engine - Motor TTS ('openai' ou 'elevenlabs')
 * @param {string} voice - Voz específica (opcional)
 * @returns {Promise<Buffer>} - Buffer do áudio gerado
 */
export async function textToSpeech(text, engine = 'openai', voice = null) {
  try {
    if (engine === 'elevenlabs') {
      return await elevenLabsTTS(text, voice);
    }
    
    // Default: OpenAI TTS
    return await openAITTS(text, voice);
  } catch (error) {
    console.error('TTS generation failed:', error.response?.data || error.message);
    throw error;
  }
}

/**
 * OpenAI TTS
 */
async function openAITTS(text, voice = null) {
  const config = TTS_ENGINES.openai;
  
  const response = await axios.post(config.url, {
    model: config.model,
    input: text,
    voice: voice || config.voice,
    speed: config.speed,
    response_format: config.format
  }, {
    headers: config.headers,
    responseType: 'arraybuffer'
  });
  
  return Buffer.from(response.data);
}

/**
 * ElevenLabs TTS
 */
async function elevenLabsTTS(text, voice = null) {
  const config = TTS_ENGINES.elevenlabs;
  
  const response = await axios.post(`${config.url}/${voice || config.voice}`, {
    text,
    model_id: 'eleven_multilingual_v2',
    voice_settings: {
      stability: 0.5,
      similarity_boost: 0.75,
      style: 0.0,
      use_speaker_boost: true
    }
  }, {
    headers: config.headers,
    responseType: 'arraybuffer'
  });
  
  return Buffer.from(response.data);
}

/**
 * Pipeline completo de espelhamento de áudio
 * @param {string|Buffer} incomingAudio - Áudio recebido do cliente
 * @param {string} tenantKey - Chave do tenant
 * @param {string} clientName - Nome do cliente (para contexto)
 * @returns {Promise<object>} - { transcription, responseText, audioBuffer, duration }
 */
export async function mirrorAudioPipeline(incomingAudio, tenantKey, clientName = 'cliente') {
  try {
    console.log(`[AudioPipeline] Iniciando para ${tenantKey}...`);
    
    // 1. Transcrever áudio recebido
    const transcription = await transcribeAudio(incomingAudio, 'input.ogg');
    console.log(`[AudioPipeline] Transcrição: ${transcription}`);
    
    // 2. Gerar resposta de texto com IA
    const responseText = await generateAudioResponse(tenantKey, transcription, clientName);
    console.log(`[AudioPipeline] Resposta: ${responseText}`);
    
    // 3. Converter resposta em áudio (TTS)
    const audioBuffer = await textToSpeech(responseText, 'openai');
    console.log(`[AudioPipeline] Áudio gerado: ${audioBuffer.length} bytes`);
    
    // 4. Estimar duração (aproximação: 150 chars/minuto)
    const estimatedDuration = Math.ceil(responseText.length / 2.5); // em segundos
    
    return {
      transcription,
      responseText,
      audioBuffer,
      duration: estimatedDuration,
      format: 'ogg' // Opus format
    };
  } catch (error) {
    console.error('[AudioPipeline] Failed:', error);
    throw error;
  }
}

/**
 * Gera resposta de texto para áudio recebido
 */
async function generateAudioResponse(tenantKey, transcription, clientName) {
  const prompt = `Você é um assistente de atendimento WhatsApp da empresa "${tenantKey}".

Cliente: ${clientName}
Áudio recebido (transcrição): "${transcription}"

Gere uma resposta em áudio natural e cordial. A resposta deve:
- Ser em português do Brasil
- Ter no máximo 2-3 frases
- Ser conversacional (como se estivesse falando pelo telefone)
- Confirmar que entendeu o problema do cliente
- Informar que vai ajudar

Exemplo de resposta boa: "Olá! Entendi que você precisa de ajuda com [problema]. Não se preocupa, vou verificar isso agora e te retorno em instantes."

Retorne APENAS o texto da resposta, sem aspas ou formatação.`;

  try {
    if (process.env.OPENAI_API_KEY && process.env.OPENAI_API_KEY !== 'sk-sua-chave-aqui') {
      const response = await axios.post('https://api.openai.com/v1/chat/completions', {
        model: 'gpt-4o-mini',
        messages: [
          { role: 'system', content: 'Você é um assistente de atendimento WhatsApp.' },
          { role: 'user', content: prompt }
        ],
        temperature: 0.7,
        max_tokens: 150
      }, {
        headers: {
          'Authorization': `Bearer ${process.env.OPENAI_API_KEY}`,
          'Content-Type': 'application/json'
        }
      });
      
      return response.data.choices[0].message.content.trim();
    }
  } catch (error) {
    console.warn('[AudioPipeline] LLM failed, using fallback:', error.message);
  }
  
  // Fallback genérico
  return `Olá ${clientName}! Recebi seu áudio e entendi sua solicitação. Vou verificar agora e te retorno em instantes com uma solução.`;
}

/**
 * Salva áudio em buffer temporário
 * @param {Buffer} audio - Buffer do áudio
 * @param {string} prefix - Prefixo do arquivo
 * @returns {Promise<string>} - Caminho do arquivo salvo
 */
export async function saveAudioTemp(audio, prefix = 'audio') {
  const tmpDir = path.join(process.cwd(), 'tmp');
  if (!fs.existsSync(tmpDir)) {
    fs.mkdirSync(tmpDir, { recursive: true });
  }
  
  const filename = `${prefix}-${Date.now()}.ogg`;
  const filepath = path.join(tmpDir, filename);
  
  fs.writeFileSync(filepath, audio);
  
  // Auto-deleta após 5 minutos
  setTimeout(() => {
    try {
      if (fs.existsSync(filepath)) {
        fs.unlinkSync(filepath);
      }
    } catch (e) {
      // Ignore
    }
  }, 5 * 60 * 1000);
  
  return filepath;
}

/**
 * Converte áudio para formato WhatsApp (.ogg opus)
 * Requer ffmpeg instalado
 * @param {Buffer} inputBuffer - Buffer de áudio de entrada
 * @param {string} outputPath - Caminho de saída
 * @returns {Promise<string>} - Caminho do arquivo convertido
 */
export async function convertToWhatsAppFormat(inputBuffer, outputPath) {
  try {
    const inputPath = await saveAudioTemp(inputBuffer, 'input');
    
    // Converte para .ogg opus 48kHz mono
    await execAsync(`ffmpeg -i "${inputPath}" -c:a libopus -b:a 32k -ar 48000 -ac 1 "${outputPath}"`);
    
    // Remove arquivo temporário de entrada
    fs.unlinkSync(inputPath);
    
    return outputPath;
  } catch (error) {
    console.error('Audio conversion failed:', error);
    throw error;
  }
}