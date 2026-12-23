-- init-db.sql - Vértice Desk Banco de Dados Inicial
-- Baseado no schema Prisma v8 (packages/prisma/schema.prisma)
-- Executar: postgres via Docker ou cliente compatível

-- ===================== EXTENSÕES =====================
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ===================== TABELAS BASE =====================

-- 1. Tenant (Empresas / Multi-tenant)
CREATE TABLE IF NOT EXISTS tenant (
    tenant_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    key VARCHAR(50) UNIQUE NOT NULL,      -- ex: "cartorio", "loja", "provedor"
    name VARCHAR(200) NOT NULL,           -- ex: "Cartório 1º Ofício"
    plan VARCHAR(50) DEFAULT 'pro',       -- "pro", "enterprise", "trial"
    status VARCHAR(20) DEFAULT 'active',  -- active, suspended, trial
    feature_flags JSONB DEFAULT '{}',       -- {"aiText": true, "aiAudio": true, ...}
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- 2. TenantQueue (Filas / Setores por empresa)
CREATE TABLE IF NOT EXISTS tenant_queue (
    queue_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id UUID NOT NULL REFERENCES tenant(tenant_id) ON DELETE CASCADE,
    name VARCHAR(200) NOT NULL,              -- ex: "Reconhecimento de Firma"
    color VARCHAR(7) NOT NULL DEFAULT '#10b981', -- cor da interface
    sort_order INT DEFAULT 0,
    working_hours JSONB,                      -- {"start": "08:00", "end": "18:00", "timezone": "America/Sao_Paulo"}
    created_at TIMESTAMP DEFAULT NOW()
);

-- 3. TenantTag (Etiquetas / Categorias por empresa)
CREATE TABLE IF NOT EXISTS tenant_tag (
    tag_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id UUID NOT NULL REFERENCES tenant(tenant_id) ON DELETE CASCADE,
    name VARCHAR(200) NOT NULL,              -- ex: "Reconhecimento de Firma"
    color VARCHAR(7),                        -- opcional
    sort_order INT DEFAULT 0,
    created_at TIMESTAMP DEFAULT NOW()
);

-- 4. User (RBAC - 4 níveis)
CREATE TABLE IF NOT EXISTS "user" (
    user_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id UUID REFERENCES tenant(tenant_id), -- NULL para SUPER_ADMIN
    email VARCHAR(255) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    name VARCHAR(200),
    role VARCHAR(50) NOT NULL DEFAULT 'atendente', -- "super_admin", "gestor", "supervisor", "atendente"
    status VARCHAR(20) DEFAULT 'active',
    last_login_at TIMESTAMP,
    created_at TIMESTAMP DEFAULT NOW()
);

-- 5. Ticket (Protocolo + Auditoria Híbrida)
CREATE TABLE IF NOT EXISTS ticket (
    protocol_code UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id UUID NOT NULL REFERENCES tenant(tenant_id),
    contact_id VARCHAR(100),                     -- ID do contato na Evolution API
    queue_id UUID REFERENCES tenant_queue(queue_id),
    assigned_to_id UUID REFERENCES "user"(user_id),
    
    status VARCHAR(30) NOT NULL DEFAULT 'TRIAGING', -- "TRIAGING", "WAITING", "IN_PROGRESS", "RESOLVED", "CLOSED"
    channel_instance VARCHAR(100) NOT NULL,       -- ex: "whatsapp-baileys-1"
    channel_mode VARCHAR(20) NOT NULL DEFAULT 'text',-- "text", "audio", "image"
    ai_summary TEXT,                             -- resumo gerado pela IA
    
    tag VARCHAR(100) DEFAULT 'Dúvida Geral',     -- etiqueta/categoria atual
    tag_source VARCHAR(20) DEFAULT 'IA',         -- "IA", "MANUAL", "SUPERVISOR"
    
    opened_at TIMESTAMP DEFAULT NOW(),
    closed_at TIMESTAMP,
    waiting_at TIMESTAMP,
    
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- 6. Message (Mensagens do ticket - texto/áudio/imagem)
CREATE TABLE IF NOT EXISTS message (
    message_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id UUID NOT NULL REFERENCES tenant(tenant_id),
    ticket_id UUID NOT NULL REFERENCES ticket(protocol_code) ON DELETE CASCADE,
    "from" VARCHAR(20) NOT NULL DEFAULT 'client', -- "client", "agent", "ai"
    type VARCHAR(20) NOT NULL DEFAULT 'text',     -- "text", "audio", "image", "document"
    
    text TEXT,                                    -- para mensagens de texto
    duration VARCHAR(10),                         -- para áudio, ex: "0:14"
    transcription TEXT,                          -- resultado Whisper (salvo no ticket)
    src TEXT,                                     -- para imagens (URL MinIO ou base64)
    
    -- Metadados de áudio (espeilhado: áudio-entrada → Whisper → LLM → TTS → áudio-saída)
    tts_engine VARCHAR(50),                       -- "piper", "coqui", "edge-tts"
    tts_voice VARCHAR(50),
    audio_format VARCHAR(10) DEFAULT 'ogg',       -- "ogg", "mp3", "wav"
    
    created_at TIMESTAMP DEFAULT NOW()
);

-- 7. TicketAuditLog (Log de auditoria - IMUTÁVEL - apenas INSERT)
CREATE TABLE IF NOT EXISTS ticket_audit_log (
    audit_log_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id UUID NOT NULL REFERENCES tenant(tenant_id),
    ticket_id UUID NOT NULL REFERENCES ticket(protocol_code) ON DELETE CASCADE,
    actor_user UUID REFERENCES "user"(user_id), -- quem fez a alteração (nullable se sistema/IA)
    actor_role VARCHAR(50),                      -- "atendente", "supervisor", "gestor", "ia"
    action VARCHAR(50) NOT NULL,                -- "status_change", "tag_change", "queue_change", "ticket_created", "message_sent"
    old_value VARCHAR(200),                     -- valor anterior (nullable se criação)
    new_value VARCHAR(200),                     -- valor novo (nullable se criação)
    description TEXT,                           -- descrição legível
    created_at TIMESTAMP DEFAULT NOW()
);

-- 8. TenantFeatureFlag (Feature Flags por empresa)
CREATE TABLE IF NOT EXISTS tenant_feature_flag (
    flag_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id UUID NOT NULL REFERENCES tenant(tenant_id) ON DELETE CASCADE,
    key VARCHAR(50) NOT NULL,                   -- "aiText", "aiAudio", "protocol", "manualTag", "pix", "catalog", "sla"
    value BOOLEAN DEFAULT true,
    activated_at TIMESTAMP,
    activated_by UUID REFERENCES "user"(user_id),
    deactivated_at TIMESTAMP,
    deactivated_by UUID REFERENCES "user"(user_id),
    reason TEXT,
    created_at TIMESTAMP DEFAULT NOW()
);

-- 9. WhatsAppInstance (Instâncias do WhatsApp)
CREATE TABLE IF NOT EXISTS whatsapp_instance (
    instance_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id UUID REFERENCES tenant(tenant_id), -- NULL = instância global/compartilhada
    name VARCHAR(200) NOT NULL,                  -- ex: "WhatsApp Cartório"
    integration VARCHAR(30) NOT NULL DEFAULT 'BAILEYS', -- "BAILEYS", "CLOUD_API"
    status VARCHAR(30) DEFAULT 'DISCONNECTED',   -- "CONNECTED", "DISCONNECTED", "QR_PENDING"
    qr_code TEXT,                                -- base64 do QR code para linking
    phone VARCHAR(30),                           -- ex: "+55 66 9999-8881"
    last_seen TIMESTAMP,
    created_at TIMESTAMP DEFAULT NOW()
);

-- ===================== ÍNDICES DE PERFORMANCE =====================

-- Índices obrigatórios por tenant (filtro em TODAS as queries)
CREATE INDEX IF NOT EXISTS idx_tenant_id ON tenant_queue(tenant_id);
CREATE INDEX IF NOT EXISTS idx_tenant_id_2 ON tenant_tag(tenant_id);
CREATE INDEX IF NOT EXISTS idx_tenant_id_3 ON "user"(tenant_id);
CREATE INDEX IF NOT EXISTS idx_tenant_id_4 ON ticket(tenant_id);
CREATE INDEX IF NOT EXISTS idx_tenant_id_5 ON message(tenant_id);
CREATE INDEX IF NOT EXISTS idx_tenant_id_6 ON tenant_feature_flag(tenant_id);

-- Índices de consulta frequentes
CREATE INDEX IF NOT EXISTS idx_ticket_status ON ticket(status);
CREATE INDEX IF NOT EXISTS idx_ticket_queue ON ticket(queue_id);
CREATE INDEX IF NOT EXISTS idx_message_ticket ON message(ticket_id);
CREATE INDEX IF NOT EXISTS idx_audit_ticket ON ticket_audit_log(ticket_id);
CREATE INDEX IF NOT EXISTS idx_audit_tenant ON ticket_audit_log(tenant_id);

-- Índices de busca em texto completo (para tags, filas)
CREATE INDEX IF NOT EXISTS idx_tag_name ON tenant_tag(name);
CREATE INDEX IF NOT EXISTS idx_queue_name ON tenant_queue(name);

-- ===================== ROTINAS DE SEED (Opcional) =====================

-- Inserir empresas iniciais (ex: Cartório, Loja, Provedor)
INSERT INTO tenant (key, name, plan, status) VALUES
    ('cartorio', 'Cartório 1º Ofício', 'pro', 'active'),
    ('loja', 'Vértice Store (Loja)', 'pro', 'active'),
    ('provedor', 'NetFlash Provedor', 'pro', 'active')
ON CONFLICT (key) DO NOTHING;

-- Inserir profiles de usuário admin inicial (senha hash bcrypt placeholder)
-- Senhas devem ser setadas posteriormente ou via migração de seed
INSERT INTO "user" (tenant_id, email, password, name, role) VALUES
    (1, 'gestor@cartorio.com', '$2a$14$placeholder', 'Gestor Cartório', 'gestor'),
    (2, 'gestor@loja.com', '$2a$14$placeholder', 'Gestor Loja', 'gestor'),
    (3, 'gestor@provedor.com', '$2a$14$placeholder', 'Gestor Provedor', 'gestor')
ON CONFLICT (email) DO NOTHING;

-- ===================== VIEWs ÚTEIS =====================

-- View: Contagem de tickets por status e fila
CREATE OR REPLACE VIEW vw_ticket_summary AS
SELECT 
    t.key AS tenant_key,
    t.name AS tenant_name,
    tq.name AS queue_name,
    t.status AS status,
    COUNT(t.protocol_code) AS total
FROM ticket t
JOIN tenant t ON t.tenant_id = t.tenant_id
LEFT JOIN tenant_queue tq ON t.queue_id = tq.queue_id
GROUP BY t.key, t.name, tq.name, t.status;

-- View: Usuários por role e tenant
CREATE OR REPLACE VIEW vw_user_roles AS
SELECT 
    t.key AS tenant_key,
    t.name AS tenant_name,
    u.role,
    u.status AS user_status,
    COUNT(u.user_id) AS total_users
FROM "user" u
JOIN tenant t ON u.tenant_id = t.tenant_id
GROUP BY t.key, t.name, u.role, u.status;

-- ===================== FIM =====================
-- Executar: psql -U postgres -f init-db.sql
-- ou via Docker: docker exec -i postgres_psql_container psql -U postgres -f /tmp/init-db.sql
EOF