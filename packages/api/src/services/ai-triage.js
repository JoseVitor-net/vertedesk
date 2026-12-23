// packages/api/src/services/ai-triage.js
// Triagem IA para classificação de intenção e encaminhamento para fila
// Suporta: OpenAI, Anthropic, ou modo simulado (fallback)

import axios from 'axios';

// Configuração de provedores IA
const AI_CONFIG = {
  openai: {
    url: 'https://api.openai.com/v1/chat/completions',
    model: 'gpt-4o-mini',
    headers: {
      'Authorization': `Bearer ${process.env.OPENAI_API_KEY}`,
      'Content-Type': 'application/json'
    }
  },
  anthropic: {
    url: 'https://api.anthropic.com/v1/messages',
    model: 'claude-3-haiku-20240307',
    headers: {
      'x-api-key': process.env.ANTHROPIC_API_KEY,
      'anthropic-version': '2023-06-01',
      'Content-Type': 'application/json'
    }
  }
};

// Categorias de triagem por tenant (exemplos)
const TRIAGE_CATEGORIES = {
  cartorio: [
    { tag: 'Reconhecimento de Firma', queue: 'Reconhecimento de Firma', keywords: ['reconhecer firma', 'reconhecimento', 'firmar', 'assinatura', 'carimbo'] },
    { tag: 'Ata Notarial PJ', queue: 'Atos Notariais PJ', keywords: ['ata notarial', 'notarial', 'empresa', 'pj', 'provar conversa'] },
    { tag: 'Certidão de Nascimento', queue: 'Certidões', keywords: ['certidão nascimento', 'certidão', 'nascimento', '2 via', 'segunda via'] },
    { tag: 'Escritura Pública', queue: 'Registro Civil', keywords: ['escritura', 'compra venda', 'imóvel', 'casa', 'terreno'] },
    { tag: 'Dúvida Geral', queue: 'Registro Civil', keywords: ['dúvida', 'pergunta', 'como faço', 'quero saber'] }
  ],
  loja: [
    { tag: 'Dúvida de Produto', queue: 'Vendas', keywords: ['produto', 'preço', 'valor', 'quanto custa', 'tem disponível'] },
    { tag: 'Troca / Devolução', queue: 'Trocas & Garantias', keywords: ['trocar', 'devolver', 'devolução', 'troca', 'tamanho errado'] },
    { tag: 'Rastreio de Pedido', queue: 'Status de Pedido', keywords: ['rastreio', 'pedido', 'status', 'onde está', 'entrega'] },
    { tag: 'Pagamento Pix', queue: 'Financeiro', keywords: ['pix', 'pagamento', 'pagar', 'boleto', 'fatura'] },
    { tag: 'Dúvida Geral', queue: 'Vendas', keywords: ['dúvida', 'pergunta', 'como faço', 'quero saber'] }
  ],
  provedor: [
    { tag: 'Sem Conexão', queue: 'Suporte Técnico', keywords: ['sem internet', 'sem sinal', 'não conecta', 'offline', 'caiu'] },
    { tag: 'Lentidão', queue: 'Suporte Técnico', keywords: ['lento', 'lentidão', 'devagar', 'travando', 'carregando'] },
    { tag: '2ª Via Boleto', queue: 'Financeiro', keywords: ['boleto', 'fatura', '2 via', 'segunda via', 'pagamento'] },
    { tag: 'Upgrade Plano', queue: 'Comercial', keywords: ['upgrade', 'aumentar', 'plano melhor', 'mais velocidade'] },
    { tag: 'Cancelamento', queue: 'Cancelamento', keywords: ['cancelar', 'cancelamento', 'encerrar', 'sair'] }
  ]
};

/**
 * Classifica intenção do cliente e sugere fila/etiqueta
 * @param {string} tenantKey - Chave do tenant (cartorio, loja, provedor)
 * @param {string} message - Mensagem do cliente
 * @param {string} mode - Modo: 'text' ou 'audio'
 * @returns {Promise<object>} - { tag, queue, confidence, summary }
 */
export async function classifyIntent(tenantKey, message, mode = 'text') {
  const categories = TRIAGE_CATEGORIES[tenantKey] || TRIAGE_CATEGORIES.cartorio;
  
  // Tenta usar IA real primeiro
  if (process.env.OPENAI_API_KEY && process.env.OPENAI_API_KEY !== 'sk-sua-chave-aqui') {
    try {
      return await classifyWithOpenAI(tenantKey, message, categories, mode);
    } catch (error) {
      console.warn('OpenAI classification failed, falling back to simulated:', error.message);
    }
  }
  
  if (process.env.ANTHROPIC_API_KEY && process.env.ANTHROPIC_API_KEY !== 'sk-ant-your-key-here') {
    try {
      return await classifyWithAnthropic(tenantKey, message, categories, mode);
    } catch (error) {
      console.warn('Anthropic classification failed, falling back to simulated:', error.message);
    }
  }
  
  // Fallback: classificação simulada por keywords
  return classifySimulated(message, categories, mode);
}

/**
 * Classificação usando OpenAI
 */
async function classifyWithOpenAI(tenantKey, message, categories, mode) {
  const categoryList = categories.map(c => `- ${c.tag}: ${c.keywords.join(', ')}`).join('\n');
  
  const prompt = `Você é um assistente de triagem para atendimento WhatsApp de uma empresa.
  
Empresa/Tenant: ${tenantKey}
Modo de entrada: ${mode === 'audio' ? 'Áudio transcrito' : 'Texto'}

Categorias disponíveis:
${categoryList}

Mensagem do cliente: "${message}"

Analise a mensagem e retorne APENAS um JSON com:
{
  "tag": "nome da etiqueta mais adequada",
  "queue": "nome da fila mais adequada",
  "confidence": 0.0 a 1.0,
  "summary": "resumo de 1-2 frases do que o cliente precisa"
}`;

  const response = await axios.post(AI_CONFIG.openai.url, {
    model: AI_CONFIG.openai.model,
    messages: [
      { role: 'system', content: 'Você é um classificador de intenção de atendimento. Retorne sempre JSON válido.' },
      { role: 'user', content: prompt }
    ],
    temperature: 0.3,
    max_tokens: 500
  }, { headers: AI_CONFIG.openai.headers });

  const content = response.data.choices[0].message.content;
  const jsonMatch = content.match(/\{[\s\S]*\}/);
  
  if (jsonMatch) {
    return JSON.parse(jsonMatch[0]);
  }
  
  throw new Error('No JSON found in response');
}

/**
 * Classificação usando Anthropic
 */
async function classifyWithAnthropic(tenantKey, message, categories, mode) {
  const categoryList = categories.map(c => `- ${c.tag}: ${c.keywords.join(', ')}`).join('\n');
  
  const prompt = `Você é um assistente de triagem para atendimento WhatsApp de uma empresa.
  
Empresa/Tenant: ${tenantKey}
Modo de entrada: ${mode === 'audio' ? 'Áudio transcrito' : 'Texto'}

Categorias disponíveis:
${categoryList}

Mensagem do cliente: "${message}"

Analise a mensagem e retorne APENAS um JSON com:
{
  "tag": "nome da etiqueta mais adequada",
  "queue": "nome da fila mais adequada",
  "confidence": 0.0 a 1.0,
  "summary": "resumo de 1-2 frases do que o cliente precisa"
}`;

  const response = await axios.post(AI_CONFIG.anthropic.url, {
    model: AI_CONFIG.anthropic.model,
    max_tokens: 500,
    messages: [
      { role: 'user', content: prompt }
    ]
  }, { headers: AI_CONFIG.anthropic.headers });

  const content = response.data.content[0].text;
  const jsonMatch = content.match(/\{[\s\S]*\}/);
  
  if (jsonMatch) {
    return JSON.parse(jsonMatch[0]);
  }
  
  throw new Error('No JSON found in response');
}

/**
 * Classificação simulada por keywords (fallback sem IA)
 */
function classifySimulated(message, categories, mode) {
  const lowerMessage = message.toLowerCase();
  let bestMatch = null;
  let bestScore = 0;
  
  for (const category of categories) {
    let score = 0;
    for (const keyword of category.keywords) {
      if (lowerMessage.includes(keyword.toLowerCase())) {
        score += 1;
      }
    }
    
    if (score > bestScore) {
      bestScore = score;
      bestMatch = category;
    }
  }
  
  if (bestMatch && bestScore > 0) {
    return {
      tag: bestMatch.tag,
      queue: bestMatch.queue,
      confidence: Math.min(bestScore / 3, 0.95),
      summary: `Cliente solicita: ${bestMatch.tag}. Classificado automaticamente por palavras-chave.`
    };
  }
  
  // Fallback para primeira categoria
  return {
    tag: categories[0].tag,
    queue: categories[0].queue,
    confidence: 0.5,
    summary: 'Mensagem não classificada com precisão. Encaminhado para fila padrão.'
  };
}

/**
 * Gera resumo do ticket para o atendente
 * @param {string} tenantKey - Chave do tenant
 * @param {string} message - Mensagem original
 * @param {object} classification - Resultado da classificação
 * @returns {Promise<string>} - Resumo
 */
export async function generateSummary(tenantKey, message, classification) {
  if (process.env.OPENAI_API_KEY && process.env.OPENAI_API_KEY !== 'sk-sua-chave-aqui') {
    try {
      const response = await axios.post(AI_CONFIG.openai.url, {
        model: AI_CONFIG.openai.model,
        messages: [
          {
            role: 'system',
            content: 'Você é um assistente que gera resumos concisos para atendentes de WhatsApp.'
          },
          {
            role: 'user',
            content: `Resuma em 1-2 frases o que este cliente precisa (para o atendente ler rapidamente):
            
Cliente classificado como: ${classification.tag}
Mensagem: "${message}"

Resumo:`
          }
        ],
        temperature: 0.3,
        max_tokens: 150
      }, { headers: AI_CONFIG.openai.headers });
      
      return response.data.choices[0].message.content.trim();
    } catch (error) {
      console.warn('Summary generation failed:', error.message);
    }
  }
  
  // Fallback
  return classification.summary;
}