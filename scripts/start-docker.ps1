# Start Docker Desktop and wait for the engine to become reachable.
$ErrorActionPreference = 'SilentlyContinue'

$candidates = @(
  'C:\Users\9823a\AppData\Local\Programs\DockerDesktop\Docker Desktop.exe',
  'C:\Program Files\Docker\Docker\Docker Desktop.exe'
)

$exe = $candidates | Where-Object { Test-Path $_ } | Select-Object -First 1

if (-not $exe) {
  Write-Output 'RESULT: docker_desktop_exe_not_found'
  exit 2
}

Write-Output ("Starting: " + $exe)
Start-Process -FilePath $exe | Out-Null

Write-Output 'Waiting for the Docker engine (up to 5 minutes)...'

$ready = $false
for ($i = 1; $i -le 60; $i++) {
  Start-Sleep -Seconds 5
  $out = docker info --format '{{.ServerVersion}}' 2>&1
  if ($LASTEXITCODE -eq 0 -and $out) {
    Write-Output ("Docker engine ready after {0} seconds. Server: {1}" -f ($i * 5), ($out -join ' '))
    $ready = $true
    break
  }
  if ($i % 6 -eq 0) { Write-Output ("  still waiting... {0}s" -f ($i * 5)) }
}

if (-not $ready) {
  Write-Output 'RESULT: docker_engine_timeout'
  exit 3
}

Write-Output 'RESULT: docker_engine_ready'
exit 0
