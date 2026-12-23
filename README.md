# 🟦 Vértice Desk

Plataforma multi-tenant de atendimento WhatsApp com triagem IA, filas por setor, RBAC e espelhamento de áudio.

## 🎯 Funcionalidades

- **Multi-tenant** — Cartório, Loja, Provedor com feature flags independentes
- **RBAC 4 níveis** — Super Admin, Gestor, Supervisor, Atendente
- **Protocolo único** — Cada atendimento gera código `2026-000XXX`
- **Triagem IA** — Classificação automática de intenção e encaminhamento para fila
- **Espelhamento de áudio** — Áudio → Whisper STT → LLM → TTS → Áudio (.ogg opus)
- **Auditoria imutável** — Log completo de alterações com quem, quando e o quê
- **Feature Flags** — Módulos ativados/desativados por empresa
- **Dark mode nativo** — Interface corporativa escura por padrão

## 🛠 Stack

| Camada | Tecnologia |
|--------|------------|
| Frontend | Next.js 14 + React 18 + Tailwind CSS |
| Backend | Fastify 5 + Node.js |
| Banco | PostgreSQL 16 (Prisma ORM) |
| Cache | Redis (opcional) |
| Storage | MinIO (opcional) |
| WhatsApp | Evolution API v2 + Baileys |
| IA | OpenAI (Whisper + GPT + TTS) / Anthropic |

## 🚀 Início Rápido

### 1. Pré-requisitos

- Node.js 18+
- Docker Desktop
- Git

### 2. Clonar e instalar

```bash
git clone https://github.com/JoseVitor-net/vertedesk.git
cd vertedesk

# Instalar dependências da raiz (Prisma 5 + bcrypt do seed)
npm install

# Instalar dependências da API
cd packages/api && npm install

# Instalar dependências do Frontend
cd ../web && npm install
cd ../..
```

### 3. Banco de dados

```bash
# Iniciar PostgreSQL
docker run -d --name vdesk-postgres -e POSTGRES_DB=vdesk -e POSTGRES_USER=vdesk -e POSTGRES_PASSWORD=vdesk_pwd -p 5432:5432 postgres:16-alpine

# Aguardar ficar pronto
docker exec vdesk-postgres pg_isready -U vdesk -d vdesk

# Rodar migrations
npx prisma migrate dev --name init --schema packages/prisma/schema.prisma

# Popular dados iniciais
node packages/prisma/seed.js
```

### 4. Variáveis de ambiente

Copie o `.env` já configurado ou crie um novo:

```env
DATABASE_URL="postgresql://vdesk:vdesk_pwd@localhost:5432/vdesk"
NEXTAUTH_SECRET="sua-chave-segura"
NEXT_PUBLIC_API_URL="http://localhost:3001"
```

### 5. Iniciar serviços

```bash
# Terminal 1 - API (porta 3001)
cd packages/api && node server.js

# Terminal 2 - Frontend (porta 3002)
cd packages/web && npx next dev -p 3002
```

### 6. Acessar

- **Frontend:** http://localhost:3002
- **API:** http://localhost:3001

## 🔐 Credenciais de Demonstração

| Perfil | E-mail | Senha |
|--------|--------|-------|
| Super Admin | admin@vertedesk.com | senha123 |
| Gestor Cartório | gestor@cartorio.com | senha123 |
| Gestor Loja | gestor@loja.com | senha123 |
| Gestor Provedor | gestor@provedor.com | senha123 |

## 📁 Estrutura

```
vertedesk/
├── packages/
│   ├── api/           # Backend Fastify
│   │   ├── src/services/
│   │   │   ├── ai-triage.js
│   │   │   ├── audio-pipeline.js
│   │   │   ├── evolution-client.js
│   │   │   └── protocol-generator.js
│   │   └── server.js
│   ├── web/           # Frontend Next.js
│   │   ├── app/
│   │   │   ├── login/
│   │   │   └── dashboard/
│   │   │       ├── atendimento/
│   │   │       ├── protocolos/
│   │   │       ├── relatorios/
│   │   │       ├── modulos/
│   │   │       └── simulador/
│   │   ├── components/
│   │   ├── hooks/
│   │   └── lib/
│   └── prisma/        # Schema + Migrations
│       ├── schema.prisma
│       └── seed.js
└── README.md
```

## 📋 Roadmap

### Sprint 1 ✅
- [x] Schema multi-tenant completo
- [x] Migrations + Seed
- [x] API CRUD básica
- [x] Interface UI base

### Sprint 2 ✅
- [x] Autenticação JWT + RBAC
- [x] Pipeline de áudio (STT/TTS)
- [x] Webhook Evolution API
- [x] Interface completa com dados reais

### Sprint 3 🔜
- [ ] Conexão WhatsApp real (QR code)
- [ ] WebSocket para tempo real
- [ ] Upload de mídia (MinIO)
- [ ] Dashboard admin (gestão de tenants)
- [ ] Testes E2E

## 📄 Licença

MIT License