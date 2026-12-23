@echo off
title Verte Desk - Setup
cd /d "%~dp0"
echo.
echo   Verte Desk - Instalando...
echo.
powershell -ExecutionPolicy Bypass -File "%~dp0setup.ps1"
echo.
pause