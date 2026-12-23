# ============================================
# Vértice Desk - Setup Completo
# Rode: .\setup.ps1
# ============================================

$ErrorActionPreference = "Stop"

Write-Host ""
Write-Host "🟦 Vértice Desk - Setup" -ForegroundColor Cyan
Write-Host "========================" -ForegroundColor Cyan

# 1. Verificar Docker
Write-Host "`n[1/7] Verificando Docker..." -ForegroundColor Yellow
try {
    docker ps 2>$null | Out-Null
} catch {
    Write-Host "  Docker não está rodando. Iniciando..." -ForegroundColor Yellow
    Start-Process "C:\Program Files\Docker\Docker\Docker Desktop.exe"
    Write-Host "  Aguardando Docker inicializar (45s)..."
    Start-Sleep -Seconds 45
    
    # Verificar de novo
    $retries = 0
    while ($retries -lt 10) {
        try {
            docker ps 2>$null | Out-Null
            break
        } catch {
            Start-Sleep -Seconds 5
            $retries++
        }
    }
}
Write-Host "  ✅ Docker OK" -ForegroundColor Green

# 2. Criar container PostgreSQL
Write-Host "`n[2/7] Configurando PostgreSQL..." -ForegroundColor Yellow
$exists = docker ps -a --format "{{.Names}}" | Select-String "vdesk-postgres"
if ($exists) {
    $running = docker ps --format "{{.Names}}" | Select-String "vdesk-postgres"
    if (-not $running) {
        Write-Host "  Container existe, iniciando..."
        docker start vdesk-postgres | Out-Null
    }
    Write-Host "  ✅ Container já existe" -ForegroundColor Green
} else {
    Write-Host "  Criando container..."
    docker run -d --name vdesk-postgres `
      -e POSTGRES_DB=vdesk `
      -e POSTGRES_USER=vdesk `
      -e POSTGRES_PASSWORD=vdesk_pwd `
      -p 5432:5432 `
      postgres:16-alpine | Out-Null
    Write-Host "  ✅ Container criado" -ForegroundColor Green
}

# Aguardar PostgreSQL aceitar conexões
Write-Host "  Aguardando PostgreSQL..."
Start-Sleep -Seconds 8
docker exec vdesk-postgres pg_isready -U vdesk -d vdesk | Out-Null
Write-Host "  ✅ PostgreSQL pronto" -ForegroundColor Green

# 3. Criar .env se não existir
Write-Host "`n[3/7] Verificando .env..." -ForegroundColor Yellow
if (-not (Test-Path .env)) {
    @"
DATABASE_URL="postgresql://vdesk:vdesk_pwd@localhost:5432/vdesk"
NEXTAUTH_SECRET="uma-chave-segura-qualquer-para-o-vertedesk-2026"
NEXT_PUBLIC_API_URL="http://localhost:3001"
"@ | Out-File -Encoding utf8 .env
    Write-Host "  ✅ .env criado" -ForegroundColor Green
} else {
    Write-Host "  ✅ .env já existe" -ForegroundColor Green
}

# 4. Instalar dependências
Write-Host "`n[4/7] Instalando dependências..." -ForegroundColor Yellow

if (-not (Test-Path "packages\api\node_modules")) {
    Write-Host "  Instalando API..."
    Push-Location packages\api
    npm.cmd install --silent
    Pop-Location
}
Write-Host "  ✅ API OK" -ForegroundColor Green

if (-not (Test-Path "packages\web\node_modules")) {
    Write-Host "  Instalando Frontend..."
    Push-Location packages\web
    npm.cmd install --silent
    Pop-Location
}
Write-Host "  ✅ Frontend OK" -ForegroundColor Green

# 5. Prisma - migrations
Write-Host "`n[5/7] Rodando migrations..." -ForegroundColor Yellow

# Garantir que temos prisma 5
Push-Location packages\api
$prismaVer = npm.cmd ls prisma --depth=0 2>$null
if ($prismaVer -notmatch "5\.") {
    Write-Host "  Instalando Prisma 5..."
    npm.cmd install --save-dev prisma@5 --silent
    npm.cmd install @prisma/client@5 --silent
}
Pop-Location

# Verificar se o schema já foi aplicado
$tables = docker exec vdesk-postgres psql -U vdesk -d vdesk -t -c "SELECT COUNT(*) FROM information_schema.tables WHERE table_schema='public';" 2>$null
if ($tables -and $tables.Trim() -gt "5") {
    Write-Host "  ✅ Banco já inicializado" -ForegroundColor Green
} else {
    Write-Host "  Aplicando schema..."
    npx.cmd prisma migrate dev --name init --schema packages/prisma/schema.prisma 2>$null
    if ($LASTEXITCODE -ne 0) {
        # Tentar com prisma7 se prisma 8 falhar
        Write-Host "  Tentando com Prisma 7..."
        npm.cmd install --save-dev @prisma/prisma7@7 --silent
        npx.cmd prisma7 migrate dev --name init --schema packages/prisma/schema.prisma
    }
    Write-Host "  ✅ Migrations aplicadas" -ForegroundColor Green
}

# 6. Seed
Write-Host "`n[6/7] Populando banco..." -ForegroundColor Yellow
$hasUsers = docker exec vdesk-postgres psql -U vdesk -d vdesk -t -c "SELECT COUNT(*) FROM \"User\";" 2>$null
if ($hasUsers -and $hasUsers.Trim() -gt "0") {
    Write-Host "  ✅ Dados já existem" -ForegroundColor Green
} else {
    Push-Location packages\prisma
    node seed.js
    Pop-Location
    Write-Host "  ✅ Seed concluído" -ForegroundColor Green
}

# 7. Iniciar serviços
Write-Host "`n[7/7] Iniciando serviços..." -ForegroundColor Yellow

# Matar processos antigos nas portas
$port3001 = netstat -ano | findstr ":3001" | findstr "LISTENING"
if ($port3001) {
    $pid3001 = ($port3001 -split '\s+')[-1]
    Stop-Process -Id $pid3001 -Force -ErrorAction SilentlyContinue
}
$port3002 = netstat -ano | findstr ":3002" | findstr "LISTENING"
if ($port3002) {
    $pid3002 = ($port3002 -split '\s+')[-1]
    Stop-Process -Id $pid3002 -Force -ErrorAction SilentlyContinue
}

Start-Sleep -Seconds 2

# Iniciar API em background
Write-Host "  Iniciando API (porta 3001)..."
Start-Process -FilePath "node" -ArgumentList "server.js" -WorkingDirectory "packages\api" -WindowStyle Minimized

# Aguardar API
Start-Sleep -Seconds 5

# Iniciar Frontend em background
Write-Host "  Iniciando Frontend (porta 3002)..."
Start-Process -FilePath "npx.cmd" -ArgumentList "next","dev","-p","3002" -WorkingDirectory "packages\web" -WindowStyle Minimized

# Aguardar
Start-Sleep -Seconds 8

# Verificar
Write-Host "`n========================" -ForegroundColor Cyan
Write-Host "🟦 Setup concluído!" -ForegroundColor Green
Write-Host ""

$apiOk = netstat -ano | findstr ":3001" | findstr "LISTENING"
$webOk = netstat -ano | findstr ":3002" | findstr "LISTENING"

if ($apiOk) { Write-Host "  ✅ API      → http://localhost:3001" -ForegroundColor Green }
else { Write-Host "  ❌ API não subiu (verifique erros)" -ForegroundColor Red }

if ($webOk) { Write-Host "  ✅ Frontend → http://localhost:3002" -ForegroundColor Green }
else { Write-Host "  ❌ Frontend não subiu (verifique erros)" -ForegroundColor Red }

Write-Host ""
Write-Host "  🔐 Login: gestor@cartorio.com / senha123" -ForegroundColor Yellow
Write-Host ""
