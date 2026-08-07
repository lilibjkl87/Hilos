Write-Host "=== Hilo-Connect - comprobacion local ===" -ForegroundColor Cyan

function Test-Port($port) {
  $c = netstat -ano | Select-String ":$port\s" | Select-String "LISTENING"
  return [bool]$c
}

function Test-ApiHealth {
  try {
    $health = Invoke-RestMethod -Uri "http://127.0.0.1:4000/api/health" -TimeoutSec 5
    return [bool]($health.ok -and $health.database)
  } catch {
    return $false
  }
}

$db = Test-Port 51214
$api = Test-Port 4000
$web = Test-Port 3000
$apiDb = if ($api) { Test-ApiHealth } else { $false }

Write-Host ""
Write-Host "Puerto 51214 (Postgres / prisma dev): $(if ($db) { 'OK' } else { 'APAGADO - ejecuta: npm run db:dev (inicia prisma dev start)' })"
Write-Host "Puerto 4000 (API Express):              $(if ($api) { 'OK' } else { 'APAGADO - ejecuta: npm run dev:api' })"
Write-Host "API conectada a base de datos:          $(if ($apiDb) { 'OK' } else { 'NO - revisa que db:dev y dev:api sigan abiertos' })"
Write-Host "Puerto 3000 (Next.js):                  $(if ($web) { 'OK' } else { 'APAGADO - ejecuta: npm run dev:web' })"
Write-Host ""

$root = Split-Path $PSScriptRoot -Parent
if (-not $db) {
  Write-Host "Terminal A: cd $root ; npm run db:dev" -ForegroundColor Yellow
}
if (-not $api) {
  Write-Host "Terminal B: cd $root ; npm run dev:api" -ForegroundColor Yellow
}
if (-not $web) {
  Write-Host "Terminal C: cd $root ; npm run dev:web" -ForegroundColor Yellow
}
if ($db -and $api -and $apiDb -and $web) {
  Write-Host "Todo listo. Abre http://localhost:3000" -ForegroundColor Green
  Write-Host "Para probar login, roles, checkout y pedidos: npm run flow:check" -ForegroundColor Green
}
