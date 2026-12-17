@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo Iniciando FINCRO PRO em http://localhost:8080
echo Mantenha esta janela aberta enquanto usar o sistema.
start "FINCRO PRO" http://localhost:8080
py -m http.server 8080
pause
