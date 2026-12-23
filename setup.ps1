# ============================================
# Vértice Desk - Setup Completo
# Rode: powershell -ExecutionPolicy Bypass -File setup.ps1
# ============================================

# SEMPRE usar a pasta onde o script está
Set-Location $PSScriptRoot
$ErrorActionPreference = "Stop"

Write-Host ""
Write-Host "Verte Desk - Setup" -ForegroundColor Cyan
Write-Host "Pasta: $PSScriptRoot" -ForegroundColor DarkGray
Write-Host "========================" -ForegroundColor Cyan

# 1. Docker
Write-Host "`n[1/7] Verificando Docker..." -ForegroundColor Yellow
try { docker ps 2>$null | Out-Null } catch {
    Write-Host "  Iniciando Docker Desktop..."
    Start-Process "C:\Program Files\Docker\Docker\Docker Desktop.exe"
    Write-Host "  Aguardando 45s..."
    Start-Sleep -Seconds 45
    $r = 0
    while ($r -lt 12) {
        try { docker ps 2>$null | Out-Null; break } catch { Start-Sleep -Seconds 5; $r++ }
    }
}
Write-Host "  OK" -ForegroundColor Green

# 2. PostgreSQL
Write-Host "`n[2/7] PostgreSQL..." -ForegroundColor Yellow
$has = docker ps -a --format "{{.Names}}" 2>$null | Select-String "vdesk-postgres"
if ($has) {
    $run = docker ps --format "{{.Names}}" 2>$null | Select-String "vdesk-postgres"
    if (-not $run) { docker start vdesk-postgres | Out-Null }
    Write-Host "  Container existente, iniciado" -ForegroundColor Green
} else {
    docker run -d --name vdesk-postgres -e POSTGRES_DB=vdesk -e POSTGRES_USER=vdesk -e POSTGRES_PASSWORD=vdesk_pwd -p 5432:5432 postgres:16-alpine | Out-Null
    Write-Host "  Container criado" -ForegroundColor Green
}
Start-Sleep -Seconds 8
docker exec vdesk-postgres pg_isready -U vdesk -d vdesk 2>$null | Out-Null
Write-Host "  PostgreSQL pronto" -ForegroundColor Green

# 3. .env
Write-Host "`n[3/7] .env..." -ForegroundColor Yellow
if (-not (Test-Path "$PSScriptRoot\.env")) {
    @'
DATABASE_URL="postgresql://vdesk:vdesk_pwd@localhost:5432/vdesk"
NEXTAUTH_SECRET="uma-chave-segura-qualquer-para-o-vertedesk-2026"
NEXT_PUBLIC_API_URL="http://localhost:3001"
'@ | Out-File -Encoding utf8 "$PSScriptRoot\.env"
    Write-Host "  .env criado" -ForegroundColor Green
} else { Write-Host "  .env ja existe" -ForegroundColor Green }

# 4. Dependencias
Write-Host "`n[4/7] Dependencias..." -ForegroundColor Yellow
if (-not (Test-Path "$PSScriptRoot\node_modules")) {
    Write-Host "  Instalando raiz (Prisma 5)..."
    Push-Location $PSScriptRoot
    npm.cmd install --silent 2>$null
    Pop-Location
}
Write-Host "  Raiz OK" -ForegroundColor Green

if (-not (Test-Path "$PSScriptRoot\packages\api\node_modules")) {
    Write-Host "  Instalando API..."
    Push-Location "$PSScriptRoot\packages\api"
    npm.cmd install --silent 2>$null
    Pop-Location
}
Write-Host "  API OK" -ForegroundColor Green

if (-not (Test-Path "$PSScriptRoot\packages\web\node_modules")) {
    Write-Host "  Instalando Frontend..."
    Push-Location "$PSScriptRoot\packages\web"
    npm.cmd install --silent 2>$null
    Pop-Location
}
Write-Host "  Frontend OK" -ForegroundColor Green

# 5. Prisma + Migrations
Write-Host "`n[5/7] Migrations..." -ForegroundColor Yellow
$prismaBin = "$PSScriptRoot\node_modules\.bin\prisma.cmd"
if (-not (Test-Path $prismaBin)) {
    Push-Location $PSScriptRoot
    npm.cmd install --silent 2>$null
    Pop-Location
}

$tables = docker exec vdesk-postgres psql -U vdesk -d vdesk -t -A -c "SELECT COUNT(*) FROM information_schema.tables WHERE table_schema='public';" 2>$null
if ($tables -and ([int]$tables.Trim()) -gt 5) {
    Write-Host "  Banco ja inicializado" -ForegroundColor Green
} else {
    Push-Location $PSScriptRoot
    & $prismaBin migrate dev --name init --schema packages/prisma/schema.prisma
    Pop-Location
    Write-Host "  Migrations aplicadas" -ForegroundColor Green
}

# 6. Seed
Write-Host "`n[6/7] Seed..." -ForegroundColor Yellow
$u = docker exec vdesk-postgres psql -U vdesk -d vdesk -t -A -c "SELECT COUNT(*) FROM \"User\";" 2>$null
if ($u -and ([int]$u.Trim()) -gt 0) {
    Write-Host "  Dados ja existem" -ForegroundColor Green
} else {
    Push-Location $PSScriptRoot
    node packages\prisma\seed.js
    Pop-Location
    Write-Host "  Seed concluido" -ForegroundColor Green
}

# 7. Iniciar
Write-Host "`n[7/7] Iniciando servicos..." -ForegroundColor Yellow
$p1 = netstat -ano | findstr ":3001" | findstr "LISTENING"
if ($p1) { $id1 = ($p1 -split '\s+')[-1]; Stop-Process -Id $id1 -Force -ErrorAction SilentlyContinue }
$p2 = netstat -ano | findstr ":3002" | findstr "LISTENING"
if ($p2) { $id2 = ($p2 -split '\s+')[-1]; Stop-Process -Id $id2 -Force -ErrorAction SilentlyContinue }
Start-Sleep -Seconds 2

Write-Host "  API (porta 3001)..."
Start-Process -FilePath "node" -ArgumentList "server.js" -WorkingDirectory "$PSScriptRoot\packages\api" -WindowStyle Minimized
Start-Sleep -Seconds 5

Write-Host "  Frontend (porta 3002)..."
Start-Process -FilePath "npx.cmd" -ArgumentList "next","dev","-p","3002" -WorkingDirectory "$PSScriptRoot\packages\web" -WindowStyle Minimized
Start-Sleep -Seconds 8

# Resultado
Write-Host "`n========================" -ForegroundColor Cyan
$api = netstat -ano | findstr ":3001" | findstr "LISTENING"
$web = netstat -ano | findstr ":3002" | findstr "LISTENING"
if ($api) { Write-Host "  API      OK  http://localhost:3001" -ForegroundColor Green } else { Write-Host "  API      FALHOU" -ForegroundColor Red }
if ($web) { Write-Host "  Frontend OK  http://localhost:3002" -ForegroundColor Green } else { Write-Host "  Frontend FALHOU" -ForegroundColor Red }
Write-Host "`n  Login: gestor@cartorio.com / senha123" -ForegroundColor Yellow
Write-Host ""
