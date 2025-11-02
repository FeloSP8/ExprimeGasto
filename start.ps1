# Script de arranque completo para GastosLimon
Write-Host "Iniciando GastosLimon..." -ForegroundColor Green

# Verificar que Docker este corriendo
Write-Host "`nVerificando Docker..." -ForegroundColor Cyan
if (-not (Get-Command docker -ErrorAction SilentlyContinue)) {
    Write-Host "Docker no esta instalado o no esta en el PATH" -ForegroundColor Red
    exit 1
}

# Verificar que Docker Desktop este corriendo
try {
    $dockerInfo = docker info 2>&1
    if ($LASTEXITCODE -ne 0) {
        Write-Host "Docker Desktop no esta corriendo!" -ForegroundColor Yellow
        Write-Host "Iniciando Docker Desktop..." -ForegroundColor Cyan

        $dockerPath = "C:\Program Files\Docker\Docker\Docker Desktop.exe"
        if (Test-Path $dockerPath) {
            Start-Process -FilePath $dockerPath

            Write-Host "Esperando a que Docker Desktop inicie..." -ForegroundColor Yellow
            $maxWait = 60
            $waited = 0
            $dockerReady = $false

            while ($waited -lt $maxWait -and -not $dockerReady) {
                Start-Sleep -Seconds 3
                $waited += 3

                try {
                    $testInfo = docker info 2>&1
                    if ($LASTEXITCODE -eq 0) {
                        $dockerReady = $true
                        Write-Host "`nDocker Desktop iniciado correctamente!" -ForegroundColor Green
                    } else {
                        Write-Host "." -NoNewline -ForegroundColor Gray
                    }
                } catch {
                    Write-Host "." -NoNewline -ForegroundColor Gray
                }
            }

            if (-not $dockerReady) {
                Write-Host "`nDocker Desktop tardo demasiado en iniciar." -ForegroundColor Red
                Write-Host "Por favor, inicialo manualmente y vuelve a ejecutar el script." -ForegroundColor Yellow
                exit 1
            }
        } else {
            Write-Host "No se encontro Docker Desktop en: $dockerPath" -ForegroundColor Red
            Write-Host "Por favor, inicia Docker Desktop manualmente." -ForegroundColor Yellow
            exit 1
        }
    } else {
        Write-Host "Docker Desktop esta corriendo correctamente" -ForegroundColor Green
    }
} catch {
    Write-Host "Error al verificar Docker Desktop" -ForegroundColor Red
    Write-Host "Por favor, asegurate de que Docker Desktop este instalado." -ForegroundColor Yellow
    exit 1
}

# Iniciar Docker Compose para la BD
Write-Host "`nIniciando base de datos PostgreSQL..." -ForegroundColor Cyan
docker-compose up -d

# Esperar a que la BD este lista
Write-Host "Esperando a que la base de datos este lista..." -ForegroundColor Yellow
$maxAttempts = 30
$attempt = 0
$dbReady = $false

while ($attempt -lt $maxAttempts -and -not $dbReady) {
    Start-Sleep -Seconds 2
    $attempt++
    
    try {
        $result = docker inspect -f '{{.State.Health.Status}}' gastoslimon-db 2>&1
        if ($LASTEXITCODE -eq 0) {
            $status = ($result | Out-String).Trim()
            if ($status -eq "healthy") {
                $dbReady = $true
                Write-Host "`nBase de datos lista!" -ForegroundColor Green
            } else {
                Write-Host "." -NoNewline -ForegroundColor Gray
            }
        } else {
            Write-Host "." -NoNewline -ForegroundColor Gray
        }
    } catch {
        Write-Host "." -NoNewline -ForegroundColor Gray
    }
}

if (-not $dbReady) {
    Write-Host "`nLa base de datos tardo mas de lo esperado, continuando..." -ForegroundColor Yellow
}

# Configurar Prisma
Write-Host "`nConfigurando Prisma..." -ForegroundColor Cyan
Set-Location backend

# Verificar si existe .env, si no, crearlo
if (-not (Test-Path .env)) {
    Write-Host "Creando archivo .env..." -ForegroundColor Yellow
    $line1 = 'DATABASE_URL="postgresql://gastoslimon:gastoslimon123@localhost:5432/exprimegasto?schema=public"'
    $line2 = 'PORT=5175'
    $line3 = 'UPLOAD_DIR=./uploads'
    Set-Content -Path .env -Value @($line1, $line2, $line3) -Encoding UTF8
}

# Generar cliente de Prisma
Write-Host "Generando cliente de Prisma..." -ForegroundColor Cyan
npm run prisma:generate

# Ejecutar migraciones
Write-Host "Ejecutando migraciones..." -ForegroundColor Cyan
npm run prisma:migrate -- --name init 2>&1 | Out-Null
if ($LASTEXITCODE -ne 0) {
    Write-Host "Intentando deploy de migraciones existentes..." -ForegroundColor Yellow
    npx prisma migrate deploy 2>&1 | Out-Null
}

Set-Location ..

# Iniciar backend y frontend en paralelo
Write-Host "`nIniciando backend y frontend..." -ForegroundColor Cyan
Write-Host "`nTodo listo! El backend estara en http://localhost:5175" -ForegroundColor Green
Write-Host "El frontend estara en http://localhost:5173`n" -ForegroundColor Green

# Iniciar backend en nueva ventana
$backendPath = Join-Path $PWD "backend"
$backendCommand = "cd '$backendPath'; npm run dev"
Start-Process powershell -ArgumentList "-NoExit", "-Command", $backendCommand

# Iniciar frontend en nueva ventana
$frontendPath = Join-Path $PWD "frontend"
$frontendCommand = "cd '$frontendPath'; npm run dev"
Start-Process powershell -ArgumentList "-NoExit", "-Command", $frontendCommand

Write-Host "Nota: Las ventanas del backend y frontend se abriran en nuevas ventanas" -ForegroundColor Gray
Write-Host "Para detener todo: ejecuta stop.ps1 o docker-compose down`n" -ForegroundColor Gray
