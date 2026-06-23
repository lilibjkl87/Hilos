Write-Host "=== Hilo-Connect - comprobacion local ===" -ForegroundColor Cyan

function Test-Port($port) {
  $c = netstat -ano | Select-String ":$port\s" | Select-String "LISTENING"
  return [bool]$c
}

$db = Test-Port 51214
$api = Test-Port 4000
$web = Test-Port 3000

Write-Host ""
Write-Host "Puerto 51214 (Postgres / prisma dev): $(if ($db) { 'OK' } else { 'APAGADO - ejecuta: npm run db:dev (inicia prisma dev start)' })"
Write-Host "Puerto 4000 (API Express):              $(if ($api) { 'OK' } else { 'APAGADO - ejecuta: npm run dev:api' })"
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
if ($db -and $api -and $web) {
  Write-Host "Todo listo. Abre http://localhost:3000" -ForegroundColor Green
}
