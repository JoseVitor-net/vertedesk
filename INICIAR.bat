@echo off
title Verte Desk - Iniciando...
echo.
echo Iniciando Verte Desk...
echo.

:: Matar processos antigos
for /f "tokens=5" %%p in ('netstat -ano ^| findstr ":3001" ^| findstr "LISTENING"') do taskkill /F /PID %%p 2>nul
for /f "tokens=5" %%p in ('netstat -ano ^| findstr ":3002" ^| findstr "LISTENING"') do taskkill /F /PID %%p 2>nul
timeout /t 2 /nobreak >nul

:: Iniciar API
echo Iniciando API (porta 3001)...
start "Verte Desk API" /min cmd /c "cd /d %~dp0packages\api && node server.js"

:: Aguardar API
timeout /t 5 /nobreak >nul

:: Iniciar Frontend
echo Iniciando Frontend (porta 3002)...
start "Verte Desk Frontend" /min cmd /c "cd /d %~dp0packages\web && npx next dev -p 3002"

:: Aguardar
timeout /t 8 /nobreak >nul

echo.
echo ================================
echo   Pronto! Acesse:
echo.
echo   http://localhost:3002
echo.
echo   Login: gestor@cartorio.com
echo   Senha: senha123
echo ================================
echo.
timeout /t 5 /nobreak >nul
start http://localhost:3002