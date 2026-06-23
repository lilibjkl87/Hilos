# Inicia hilo-connect para demostración (Windows)
# Uso: powershell -ExecutionPolicy Bypass -File scripts/iniciar-presentacion.ps1

$ErrorActionPreference = "Stop"
$root = Split-Path $PSScriptRoot -Parent
Set-Location $root

Write-Host ""
Write-Host "=== hilo-connect — inicio para presentacion ===" -ForegroundColor Cyan
Write-Host ""

# Node.js
if (-not (Get-Command node -ErrorAction SilentlyContinue)) {
  Write-Host "ERROR: Instala Node.js LTS desde https://nodejs.org (version 20 o 22)" -ForegroundColor Red
  exit 1
}
Write-Host "Node: $(node -v)" -ForegroundColor Green

# .env
if (-not (Test-Path "$root\.env")) {
  if (Test-Path "$root\.env.presentacion") {
    Copy-Item "$root\.env.presentacion" "$root\.env"
    Write-Host "Creado .env desde .env.presentacion" -ForegroundColor Green
  } else {
    Write-Host "ERROR: Falta .env — copia .env.presentacion a .env" -ForegroundColor Red
    exit 1
  }
}

# Dependencias
if (-not (Test-Path "$root\node_modules")) {
  Write-Host "Instalando dependencias (npm install)... puede tardar varios minutos." -ForegroundColor Yellow
  npm install
  if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
}

# Base de datos + datos demo (solo si no hay node_modules recien o usuario quiere)
if (-not (Test-Path "$root\.presentacion-lista")) {
  Write-Host ""
  Write-Host "Configurando base de datos y datos demo (primera vez)..." -ForegroundColor Yellow
  npx prisma dev -d 2>&1 | Out-Null
  Start-Sleep -Seconds 12
  npm run setup
  if ($LASTEXITCODE -ne 0) {
    Write-Host "Si fallo setup: deja abierta una terminal con 'npm run db:dev' y vuelve a ejecutar este script." -ForegroundColor Yellow
  } else {
    New-Item -ItemType File -Path "$root\.presentacion-lista" -Force | Out-Null
  }
}

Write-Host ""
Write-Host "Abriendo 2 ventanas:" -ForegroundColor Cyan
Write-Host "  1) Base de datos (no cerrar)" -ForegroundColor White
Write-Host "  2) Web + API (no cerrar)" -ForegroundColor White
Write-Host ""

Start-Process powershell -ArgumentList @(
  "-NoExit",
  "-Command",
  "cd '$root'; Write-Host 'BASE DE DATOS - no cierres esta ventana' -ForegroundColor Magenta; npm run db:dev"
)

Start-Sleep -Seconds 12

Start-Process powershell -ArgumentList @(
  "-NoExit",
  "-Command",
  "cd '$root'; Write-Host 'WEB + API - no cierres esta ventana' -ForegroundColor Cyan; npm run dev"
)

Start-Sleep -Seconds 5
Start-Process "http://localhost:3000"

Write-Host ""
Write-Host "Listo. Navegador: http://localhost:3000" -ForegroundColor Green
Write-Host "Cuentas: lee CUENTAS-DEMO.txt en la carpeta del proyecto" -ForegroundColor Green
Write-Host ""
Write-Host "Comprobar: npm run dev:check" -ForegroundColor Gray
Write-Host ""
