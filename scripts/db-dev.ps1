# Inicia Postgres local (Prisma Dev) — primera vez crea el servidor "default"
$ErrorActionPreference = "Continue"
$root = Split-Path $PSScriptRoot -Parent
Set-Location $root

$ls = npx prisma dev ls 2>&1 | Out-String

if ($ls -match "default\s+running") {
  Write-Host ""
  Write-Host "Base de datos YA esta corriendo (servidor 'default')." -ForegroundColor Green
  Write-Host "No cierres esta ventana. Al terminar: npm run db:stop" -ForegroundColor Gray
  Write-Host ""
  while ($true) { Start-Sleep -Seconds 3600 }
}

if ($ls -match "default\s+not_running") {
  Write-Host "Reiniciando servidor Prisma 'default'..." -ForegroundColor Yellow
  npx prisma dev start default
  exit $LASTEXITCODE
}

Write-Host "Primera vez: creando servidor Prisma 'default'..." -ForegroundColor Yellow
Write-Host "(La ventana queda abierta mientras la base de datos corre)" -ForegroundColor Gray
Write-Host ""
npx prisma dev
