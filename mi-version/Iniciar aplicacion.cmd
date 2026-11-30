@echo off
cd /d "%~dp0"
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0tools\iniciar.ps1" -Abrir
if errorlevel 1 pause
