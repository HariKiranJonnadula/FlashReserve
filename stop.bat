@echo off
REM ==============================================================================
REM 🛑 FlashReserve — Windows 1-Click Shutdown Script (stop.bat)
REM ==============================================================================
REM INSTRUCTIONS:
REM   Double-click this file in Windows File Explorer
REM   OR in Command Prompt / PowerShell run:
REM     .\stop.bat
REM ==============================================================================

cd /d "%~dp0"
echo ==================================================================
echo 🛑 Stopping FlashReserve Services...
echo ==================================================================

REM Free Port 3000 (API)
for /f "tokens=5" %%a in ('netstat -aon ^| findstr ":3000 "') do (
  if not "%%a"=="0" (
    echo Stopping API service on Port 3000 PID: %%a...
    taskkill /F /PID %%a >nul 2>&1
  )
)

REM Free Port 5173 (Web)
for /f "tokens=5" %%a in ('netstat -aon ^| findstr ":5173 "') do (
  if not "%%a"=="0" (
    echo Stopping Web Frontend on Port 5173 PID: %%a...
    taskkill /F /PID %%a >nul 2>&1
  )
)

echo.
echo ==================================================================
echo ✅ All FlashReserve services have been stopped!
echo ------------------------------------------------------------------
echo 🚀 To START again: double-click start.bat OR run bash start.sh
echo ==================================================================
ping 127.0.0.1 -n 3 >nul
