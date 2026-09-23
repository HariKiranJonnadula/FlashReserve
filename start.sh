#!/usr/bin/env bash
# ==============================================================================
# ⚡ FlashReserve — Startup Script (start.sh)
# ==============================================================================
# HOW TO RUN:
#   In Git Bash, WSL, Linux, or macOS terminal:
#     bash start.sh
#     OR
#     ./start.sh
#
# WHAT THIS SCRIPT DOES:
#   1. Verifies compiled backend and worker code exists (builds if missing).
#   2. Starts all 3 services concurrently with unified, color-coded live logs:
#      - 🔵 [api]    API Gateway running on http://localhost:3000
#      - 🟡 [worker] Seat Expiry & Notification Worker
#      - 🟢 [web]    Vite Web Frontend running on http://localhost:5173
#   3. You can stop all services anytime by pressing Ctrl + C in this window,
#      or by running 'bash stop.sh' in another terminal.
# ==============================================================================

set -e

# Change to project root directory
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$SCRIPT_DIR"

echo "=================================================================="
echo "⚡ FlashReserve — High-Concurrency Flash Ticket System"
echo "   Database: Supabase Cloud PostgreSQL"
echo "   Cache:    Upstash Cloud Redis (TLS)"
echo "=================================================================="

# Check if build output exists
if [ ! -f "apps/api/dist/main.js" ] || [ ! -f "apps/worker/dist/main.js" ]; then
  echo "📦 Compiling packages (first run)..."
  npm run build
fi

echo ""
echo "🌐 Web Application:        http://localhost:5173"
echo "☸️  K8s Scaling Visualizer: http://localhost:5173/scaling"
echo "👥 Split-Screen Demo:      http://localhost:5173/demo"
echo "📚 Swagger API Docs:       http://localhost:3000/api/docs"
echo "📊 Prometheus Metrics:     http://localhost:3000/metrics"
echo "------------------------------------------------------------------"
echo "💡 Press Ctrl + C to stop all services."
echo "   OR in another terminal run: bash stop.sh"
echo "=================================================================="
echo ""

# Launch all 3 services concurrently with live logs
npm run dev
