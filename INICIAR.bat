@echo title Verte Desk - Iniciando...
@echo off
cd /d "%~dp0"
echo.
echo   Iniciando Verte Desk...
echo.

:: Matar processos antigos
for /f "tokens=5" %%p in ('netstat -ano ^| findstr ":3001" ^| findstr "LISTENING"') do taskkill /F /PID %%p 2>nul
for /f "tokens=5" %%p in ('netstat -ano ^| findstr ":3002" ^| findstr "LISTENING"') do taskkill /F /PID %%p 2>nul
timeout /t 2 /nobreak >nul

:: Iniciar API
echo   API (porta 3001)...
start "Verte Desk API" /min cmd /c "cd /d %~dp0packages\api && node server.js"

timeout /t 5 /nobreak >nul

:: Iniciar Frontend
echo   Frontend (porta 3002)...
start "Verte Desk Frontend" /min cmd /c "cd /d %~dp0packages\web && npx next dev -p 3002"

timeout /t 8 /nobreak >nul

echo.
echo   Pronto! http://localhost:3002
echo   Login: gestor@cartorio.com / senha123
echo.
start http://localhost:3002