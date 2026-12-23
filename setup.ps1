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

# Remove cliente "fantasma" do Prisma em packages/api: versoes antigas do package.json
# instalavam la e sombreiam o da raiz, derrubando a API com "did not initialize yet"
Remove-Item -Recurse -Force "$PSScriptRoot\packages\api\node_modules\@prisma" -ErrorAction SilentlyContinue
Remove-Item -Recurse -Force "$PSScriptRoot\packages\api\node_modules\.prisma" -ErrorAction SilentlyContinue

# 5. Prisma + Migrations
Write-Host "`n[5/7] Migrations..." -ForegroundColor Yellow
$prismaBin = "$PSScriptRoot\node_modules\.bin\prisma.cmd"
if (-not (Test-Path $prismaBin)) {
    Push-Location $PSScriptRoot
    npm.cmd install --silent 2>$null
    Pop-Location
}

# SEMPRE gera o Prisma Client na raiz (mesmo com banco ja migrado, sem isso a API nao sobe)
& $prismaBin generate --schema "$PSScriptRoot\packages\prisma\schema.prisma"
Write-Host "  Prisma Client gerado" -ForegroundColor Green

$tables = "0"
try {
    $out = docker exec vdesk-postgres psql -U vdesk -d vdesk -t -A -c "SELECT COUNT(*) FROM information_schema.tables WHERE table_schema='public';" 2>$null
    if ($out) { $tables = $out.Trim() }
} catch { $tables = "0" }

if ([int]$tables -gt 5) {
    Write-Host "  Banco ja inicializado" -ForegroundColor Green
} else {
    Write-Host "  Aplicando schema..."
    & $prismaBin migrate dev --name init --schema "$PSScriptRoot\packages\prisma\schema.prisma"
    Write-Host "  Migrations aplicadas" -ForegroundColor Green
}

# 6. Seed (idempotente - todos os registros usam upsert, pode rodar sempre)
Write-Host "`n[6/7] Seed..." -ForegroundColor Yellow
try {
    node "$PSScriptRoot\packages\prisma\seed.js"
    Write-Host "  Seed concluido" -ForegroundColor Green
} catch {
    Write-Host "  Seed FALHOU: $_" -ForegroundColor Red
}

# 7. Iniciar
Write-Host "`n[7/7] Iniciando servicos..." -ForegroundColor Yellow
$p1 = netstat -ano | findstr ":3001" | findstr "LISTENING"
if ($p1) { $id1 = ($p1 -split '\s+')[-1]; Stop-Process -Id $id1 -Force -ErrorAction SilentlyContinue }
$p2 = netstat -ano | findstr ":3002" | findstr "LISTENING"
if ($p2) { $id2 = ($p2 -split '\s+')[-1]; Stop-Process -Id $id2 -Force -ErrorAction SilentlyContinue }
Start-Sleep -Seconds 2

Write-Host "  API (porta 3001)..."
Remove-Item "$PSScriptRoot\api.log","$PSScriptRoot\api.err.log" -Force -ErrorAction SilentlyContinue
Start-Process -FilePath "node" -ArgumentList "server.js" -WorkingDirectory "$PSScriptRoot\packages\api" -WindowStyle Minimized -RedirectStandardOutput "$PSScriptRoot\api.log" -RedirectStandardError "$PSScriptRoot\api.err.log"
Start-Sleep -Seconds 6

Write-Host "  Frontend (porta 3002)..."
Remove-Item "$PSScriptRoot\web.log","$PSScriptRoot\web.err.log" -Force -ErrorAction SilentlyContinue
Start-Process -FilePath "npx.cmd" -ArgumentList "next","dev","-p","3002" -WorkingDirectory "$PSScriptRoot\packages\web" -WindowStyle Minimized -RedirectStandardOutput "$PSScriptRoot\web.log" -RedirectStandardError "$PSScriptRoot\web.err.log"
Start-Sleep -Seconds 10

# Resultado
Write-Host "`n========================" -ForegroundColor Cyan
$api = netstat -ano | findstr ":3001" | findstr "LISTENING"
$web = netstat -ano | findstr ":3002" | findstr "LISTENING"
if ($api) { Write-Host "  API      OK  http://localhost:3001" -ForegroundColor Green } else {
    Write-Host "  API      FALHOU - ultimo erro:" -ForegroundColor Red
    $e1 = Get-Content "$PSScriptRoot\api.err.log" -Tail 25 -ErrorAction SilentlyContinue
    $e2 = Get-Content "$PSScriptRoot\api.log" -Tail 15 -ErrorAction SilentlyContinue
    if ($e1) { Write-Host ($e1 -join "`n") -ForegroundColor Red }
    if ($e2) { Write-Host ($e2 -join "`n") -ForegroundColor DarkGray }
}
if ($web) { Write-Host "  Frontend OK  http://localhost:3002" -ForegroundColor Green } else {
    Write-Host "  Frontend FALHOU - ultimo erro:" -ForegroundColor Red
    $w1 = Get-Content "$PSScriptRoot\web.err.log" -Tail 25 -ErrorAction SilentlyContinue
    $w2 = Get-Content "$PSScriptRoot\web.log" -Tail 15 -ErrorAction SilentlyContinue
    if ($w1) { Write-Host ($w1 -join "`n") -ForegroundColor Red }
    if ($w2) { Write-Host ($w2 -join "`n") -ForegroundColor DarkGray }
}
Write-Host "`n  Login: gestor@cartorio.com / senha123" -ForegroundColor Yellow
Write-Host ""
