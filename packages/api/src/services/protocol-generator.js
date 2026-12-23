// packages/api/src/services/protocol-generator.js
// Geração automática de protocolo sequencial por tenant
// Formato: 2026-000142 (ano + sequência de 6 dígitos)

import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

/**
 * Gera próximo protocolo sequencial para um tenant
 * @param {string} tenantId - UUID do tenant
 * @returns {Promise<string>} - Protocolo no formato "2026-000142"
 */
export async function generateProtocol(tenantId) {
  const year = new Date().getFullYear();
  
  // Busca o último protocolo do ano atual para este tenant
  const lastTicket = await prisma.ticket.findFirst({
    where: {
      tenantId,
      protocol_code: {
        startsWith: `${year}-`
      }
    },
    orderBy: {
      protocol_code: 'desc'
    },
    select: {
      protocol_code: true
    }
  });
  
  let sequence = 1;
  
  if (lastTicket) {
    // Extrai a sequência do último protocolo
    const lastSeq = parseInt(lastTicket.protocol_code.split('-')[1], 10);
    sequence = lastSeq + 1;
  }
  
  // Formata com zeros à esquerda (6 dígitos)
  const formattedSeq = String(sequence).padStart(6, '0');
  
  return `${year}-${formattedSeq}`;
}

/**
 * Valida formato de protocolo
 * @param {string} protocol - Protocolo a validar
 * @returns {boolean} - True se válido
 */
export function validateProtocol(protocol) {
  const regex = /^\d{4}-\d{6}$/;
  return regex.test(protocol);
}

/**
 * Extrai ano e sequência do protocolo
 * @param {string} protocol - Protocolo no formato "2026-000142"
 * @returns {object} - { year: number, sequence: number }
 */
export function parseProtocol(protocol) {
  const [year, seq] = protocol.split('-');
  return {
    year: parseInt(year, 10),
    sequence: parseInt(seq, 10)
  };
}