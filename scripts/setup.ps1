$ErrorActionPreference = "Stop"
$root = Split-Path $PSScriptRoot -Parent
Set-Location $root

$ls = npx prisma dev ls 2>&1 | Out-String

if ($ls -notmatch "default\s+running") {
  if ($ls -match "default\s+not_running") {
    Write-Host "Iniciando servidor Prisma 'default'..." -ForegroundColor Yellow
    npx prisma dev start default | Out-Null
    Start-Sleep -Seconds 8
  } else {
    Write-Host "Creando servidor Prisma 'default' (primera vez)..." -ForegroundColor Yellow
    npx prisma dev -d | Out-Null
    Start-Sleep -Seconds 12
  }
}

npm run db:push
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

npm run db:seed
exit $LASTEXITCODE
