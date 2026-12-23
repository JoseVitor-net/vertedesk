@echo off
cd /d "C:\Users\admin\Documents\Projeto Padrão"
call npm exec --yes prisma@latest migrate dev --name init