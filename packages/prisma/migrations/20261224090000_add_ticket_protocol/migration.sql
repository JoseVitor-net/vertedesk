-- Renomeia a chave primária de Ticket: a coluna se chamava "protocol_code"
-- mas armazenava o UUID interno, o que impedia guardar o protocolo humano
-- (2026-000001) e quebrava todas as buscas por protocolo.
ALTER TABLE "Ticket" RENAME COLUMN "protocol_code" TO "ticket_id";

-- Adiciona o protocolo humano exibido ao usuário. Único por tenant.
ALTER TABLE "Ticket" ADD COLUMN "protocol" TEXT;

-- Backfill para eventuais registros já existentes (banco vazio: nenhum).
UPDATE "Ticket" AS t
SET "protocol" = '1970-' || lpad(n.ord::text, 6, '0')
FROM (
  SELECT "ticket_id", row_number() OVER (ORDER BY "created_at", "ticket_id") AS ord
  FROM "Ticket"
) AS n
WHERE t."ticket_id" = n."ticket_id" AND t."protocol" IS NULL;

ALTER TABLE "Ticket" ALTER COLUMN "protocol" SET NOT NULL;

CREATE UNIQUE INDEX "Ticket_tenant_id_protocol_key" ON "Ticket"("tenant_id", "protocol");
