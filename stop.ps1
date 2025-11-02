# Script para detener todo
Write-Host "🛑 Deteniendo GastosLimon..." -ForegroundColor Yellow

# Detener Docker Compose
Write-Host "`n🗄️  Deteniendo base de datos..." -ForegroundColor Cyan
docker-compose down

Write-Host "`n✅ Todo detenido!" -ForegroundColor Green
Write-Host "💡 Nota: Si las ventanas de backend/frontend siguen abiertas, ciérralas manualmente" -ForegroundColor Gray

