#!/bin/bash

# Script de arranque completo para GastosLimon
echo "🚀 Iniciando GastosLimon..."

# Verificar que Docker esté corriendo
echo ""
echo "📦 Verificando Docker..."
if ! command -v docker &> /dev/null; then
    echo "❌ Docker no está instalado o no está en el PATH"
    exit 1
fi

# Iniciar Docker Compose para la BD
echo ""
echo "🗄️  Iniciando base de datos PostgreSQL..."
docker-compose up -d

# Esperar a que la BD esté lista
echo ""
echo "⏳ Esperando a que la base de datos esté lista..."
max_attempts=30
attempt=0
db_ready=false

while [ $attempt -lt $max_attempts ] && [ "$db_ready" = false ]; do
    sleep 2
    attempt=$((attempt + 1))
    
    container_status=$(docker inspect -f '{{.State.Health.Status}}' gastoslimon-db 2>/dev/null)
    if [ "$container_status" = "healthy" ]; then
        db_ready=true
        echo ""
        echo "✅ Base de datos lista!"
    else
        echo -n "."
    fi
done

if [ "$db_ready" = false ]; then
    echo ""
    echo "⚠️  La base de datos tardó más de lo esperado, continuando..."
fi

# Configurar Prisma
echo ""
echo "🔧 Configurando Prisma..."
cd backend || exit 1

# Verificar si existe .env, si no, crearlo
if [ ! -f .env ]; then
    echo "📝 Creando archivo .env..."
    cat > .env << EOF
DATABASE_URL="postgresql://gastoslimon:gastoslimon123@localhost:5432/exprimegasto?schema=public"
PORT=5175
UPLOAD_DIR=./uploads
EOF
fi

# Generar cliente de Prisma
echo "🔨 Generando cliente de Prisma..."
npm run prisma:generate

# Ejecutar migraciones
echo "🔄 Ejecutando migraciones..."
npm run prisma:migrate -- --name init 2>/dev/null
if [ $? -ne 0 ]; then
    # Si falla, probablemente ya existen migraciones, intentar solo deploy
    echo "⚠️  Intentando deploy de migraciones existentes..."
    npx prisma migrate deploy 2>/dev/null
fi

cd .. || exit 1

# Iniciar backend y frontend en paralelo
echo ""
echo "🎯 Iniciando backend y frontend..."
echo ""
echo "✨ Todo listo! El backend estará en http://localhost:5175"
echo "✨ El frontend estará en http://localhost:5173 (o el puerto que Vite asigne)"
echo ""

# Iniciar backend en background
cd backend && npm run dev > ../backend.log 2>&1 &
BACKEND_PID=$!

# Iniciar frontend en background
cd ../frontend && npm run dev > ../frontend.log 2>&1 &
FRONTEND_PID=$!

cd .. || exit 1

# Guardar PIDs para poder detenerlos después
echo $BACKEND_PID > .backend.pid
echo $FRONTEND_PID > .frontend.pid

echo "📋 Backend PID: $BACKEND_PID"
echo "📋 Frontend PID: $FRONTEND_PID"
echo "🛑 Para detener todo: ejecuta './stop.sh' o 'docker-compose down'"
echo ""
echo "📄 Logs disponibles en: backend.log y frontend.log"
echo ""

