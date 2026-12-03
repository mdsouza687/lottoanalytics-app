@echo off
rem Duplo clique: baixa o instalador mais recente do LottoAnalytics para
rem "Downloads\LottoAnalytics Instalador" e apaga os antigos dessa pasta.
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0baixar-instalador.ps1"
echo.
pause
