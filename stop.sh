#!/usr/bin/env bash
# ==============================================================================
# 🛑 FlashReserve — Shutdown Script (stop.sh)
# ==============================================================================
# HOW TO RUN:
#   In Git Bash, WSL, Linux, or macOS terminal:
#     bash stop.sh
#     OR
#     ./stop.sh
#
# WHAT THIS SCRIPT DOES:
#   1. Detects and forcefully terminates any active processes listening on:
#      - Port 3000 (FlashReserve API Gateway)
#      - Port 5173 (FlashReserve Vite Web Frontend)
#   2. Works seamlessly across Windows (Git Bash/MSYS), Linux, macOS, and WSL.
# ==============================================================================

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$SCRIPT_DIR"

echo "=================================================================="
echo "🛑 Stopping All FlashReserve Services..."
echo "=================================================================="

# Check for Windows / Git Bash taskkill command
if command -v taskkill &> /dev/null; then
  # Free port 3000 (API)
  for p in $(netstat -ano 2>/dev/null | grep ":3000 " | awk '{print $NF}' | tr -d '\r' | sort -u); do
    if [ -n "$p" ] && [ "$p" != "0" ]; then
      echo "Stopping API service on Port 3000 (PID: $p)..."
      taskkill //F //PID "$p" 2>/dev/null || true
    fi
  done

  # Free port 5173 (Vite Web)
  for p in $(netstat -ano 2>/dev/null | grep ":5173 " | awk '{print $NF}' | tr -d '\r' | sort -u); do
    if [ -n "$p" ] && [ "$p" != "0" ]; then
      echo "Stopping Web Frontend on Port 5173 (PID: $p)..."
      taskkill //F //PID "$p" 2>/dev/null || true
    fi
  done
else
  # Linux / macOS / WSL
  if command -v lsof &> /dev/null; then
    lsof -ti :3000 | xargs kill -9 2>/dev/null || true
    lsof -ti :5173 | xargs kill -9 2>/dev/null || true
  elif command -v fuser &> /dev/null; then
    fuser -k 3000/tcp 2>/dev/null || true
    fuser -k 5173/tcp 2>/dev/null || true
  fi
fi

echo ""
echo "=================================================================="
echo "✅ All FlashReserve services have been stopped successfully!"
echo "   - API Gateway (Port 3000): Stopped"
echo "   - Web Frontend (Port 5173): Stopped"
echo "------------------------------------------------------------------"
echo "🚀 To START again: run 'bash start.sh' or 'start.bat'"
echo "=================================================================="
