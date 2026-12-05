# Report dev server reachability and seeded database contents.
$ErrorActionPreference = 'SilentlyContinue'

Write-Output '=== Dev server ==='
try {
  $r = Invoke-WebRequest -Uri 'http://localhost:3000' -UseBasicParsing -TimeoutSec 30
  Write-Output ("home_status=" + [int]$r.StatusCode)
  Write-Output ("home_bytes=" + $r.RawContentLength)
} catch {
  Write-Output ("home_error=" + $_.Exception.Message)
}

Write-Output ''
Write-Output '=== Container ==='
docker ps --filter 'name=schematics-board-db' --format '{{.Names}} | {{.Status}} | {{.Ports}}'

Write-Output ''
Write-Output '=== Seeded hardware models (category|name|layouts) ==='
$modelsSql = 'SELECT category, name, "layoutCount" FROM "HardwareModel" ORDER BY "sortOrder";'
docker exec schematics-board-db psql -U schematics -d schematics_board -t -A -F '|' -c $modelsSql

Write-Output ''
Write-Output '=== Row counts (users|orders|licenses|activations|models) ==='
$countsSql = 'SELECT (SELECT count(*) FROM "User"), (SELECT count(*) FROM "Order"), (SELECT count(*) FROM "LicenseKey"), (SELECT count(*) FROM "DeviceActivation"), (SELECT count(*) FROM "HardwareModel");'
docker exec schematics-board-db psql -U schematics -d schematics_board -t -A -F '|' -c $countsSql
