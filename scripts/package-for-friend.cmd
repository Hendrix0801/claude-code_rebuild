@echo off
REM Windows：一键 build + 生成朋友用 zip（需已安装 Bun 并在 PATH 中）
cd /d "%~dp0.."
bun run scripts/package-for-friend.ts
if errorlevel 1 exit /b 1
echo.
pause
