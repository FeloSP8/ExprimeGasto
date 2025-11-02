#!/bin/bash

# Script para detener todo
echo "🛑 Deteniendo GastosLimon..."

# Leer PIDs si existen
if [ -f .backend.pid ]; then
    BACKEND_PID=$(cat .backend.pid)
    echo ""
    echo "🛑 Deteniendo backend (PID: $BACKEND_PID)..."
    kill $BACKEND_PID 2>/dev/null || true
    rm .backend.pid
fi

if [ -f .frontend.pid ]; then
    FRONTEND_PID=$(cat .frontend.pid)
    echo "🛑 Deteniendo frontend (PID: $FRONTEND_PID)..."
    kill $FRONTEND_PID 2>/dev/null || true
    rm .frontend.pid
fi

# Detener Docker Compose
echo ""
echo "🗄️  Deteniendo base de datos..."
docker-compose down

echo ""
echo "✅ Todo detenido!"

