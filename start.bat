@echo off
REM ==============================================================================
REM ⚡ FlashReserve — Windows 1-Click Startup Script (start.bat)
REM ==============================================================================
REM INSTRUCTIONS:
REM   Double-click this file in Windows File Explorer
REM   OR in Command Prompt / PowerShell run:
REM     .\start.bat
REM ==============================================================================

cd /d "%~dp0"
title FlashReserve Services (Live)

echo ==================================================================
echo ⚡ FlashReserve — High-Concurrency Flash Ticket System
echo    Database: Supabase Cloud PostgreSQL
echo    Cache:    Upstash Cloud Redis (TLS)
echo ==================================================================

if not exist "apps\api\dist\main.js" (
  echo 📦 Compiling workspace packages...
  call npm run build
)

echo.
echo 🌐 Web Application:        http://localhost:5173
echo ☸️  K8s Scaling Visualizer: http://localhost:5173/scaling
echo 👥 Split-Screen Demo:      http://localhost:5173/demo
echo 📚 Swagger API Docs:       http://localhost:3000/api/docs
echo 📊 Prometheus Metrics:     http://localhost:3000/metrics
echo ------------------------------------------------------------------
echo 💡 Press Ctrl + C to stop all services.
echo    OR in another window run: stop.bat
echo ==================================================================
echo.

call npm run dev
pause
