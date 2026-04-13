@echo off
REM Run deploy.ps1 from repo root (double-click friendly)
cd /d "%~dp0.."
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0deploy.ps1"
if errorlevel 1 exit /b 1
echo.
pause
