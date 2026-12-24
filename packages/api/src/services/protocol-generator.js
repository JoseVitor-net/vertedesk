// packages/api/src/services/protocol-generator.js
// Geração automática de protocolo sequencial por tenant
// Formato: 2026-000001 (ano + sequência de 6 dígitos)

/**
 * Gera o próximo protocolo sequencial de um tenant DENTRO de uma transação.
 *
 * Por que advisory lock: duas criações simultâneas para o mesmo tenant/ano
 * travariam na mesma sequência sem ele. O lock é liberado sozinho quando a
 * transação termina (commit ou rollback).
 *
 * Por que MAX() e não COUNT(*): COUNT colide sempre que um ticket é apagado,
 * porque a contagem volta a menor que o maior protocolo já emitido.
 *
 * @param {object} tx - cliente Prisma dentro de prisma.$transaction(...)
 * @param {string} tenantId - UUID do tenant
 * @returns {Promise<string>} protocolo no formato "2026-000001"
 */
export async function generateProtocol(tx, tenantId) {
  const year = new Date().getFullYear();
  const prefix = `${year}-`;
  const lockKey = `vertedesk:protocol:${tenantId}:${year}`;

  // Serializa a geração por tenant/ano até o fim da transação.
  // O lock retorna `void`, que o Prisma não desserializa - por isso o
  // embrulho em subconsulta devolvendo um inteiro.
  await tx.$queryRaw`
    SELECT 1 AS locked
    FROM (SELECT pg_advisory_xact_lock(hashtextextended(${lockKey}, 0))) AS taken
  `;

  const rows = await tx.$queryRaw`
    SELECT COALESCE(MAX(NULLIF(split_part("protocol", '-', 2), '')::bigint), 0)::bigint AS maxseq
    FROM "Ticket"
    WHERE "tenant_id" = ${tenantId}::uuid
      AND "protocol" LIKE ${prefix + '%'}
  `;

  const sequence = Number(rows?.[0]?.maxseq ?? 0) + 1;
  return `${prefix}${String(sequence).padStart(6, '0')}`;
}

/**
 * Valida formato de protocolo
 * @param {string} protocol - Protocolo a validar
 * @returns {boolean} - True se válido
 */
export function validateProtocol(protocol) {
  return /^\d{4}-\d{6}$/.test(protocol);
}

/**
 * Extrai ano e sequência do protocolo
 * @param {string} protocol - Protocolo no formato "2026-000001"
 * @returns {object} - { year: number, sequence: number }
 */
export function parseProtocol(protocol) {
  const [year, seq] = String(protocol).split('-');
  return {
    year: parseInt(year, 10),
    sequence: parseInt(seq, 10),
  };
}
