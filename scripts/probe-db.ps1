# Environment probe for local PostgreSQL / Docker availability.
$ErrorActionPreference = 'SilentlyContinue'

Write-Output '=== Services (postgres/docker) ==='
Get-Service | Where-Object { $_.Name -match 'postgres|docker' -or $_.DisplayName -match 'postgres|docker' } |
  Select-Object Name, Status, DisplayName | Format-Table -AutoSize | Out-String -Width 200

Write-Output '=== Ports ==='
foreach ($p in 5432, 5433, 5434, 3306) {
  $r = Test-NetConnection -ComputerName 127.0.0.1 -Port $p -InformationLevel Quiet -WarningAction SilentlyContinue
  Write-Output ("port {0} = {1}" -f $p, $r)
}

Write-Output '=== Binaries in PATH ==='
foreach ($n in 'psql', 'pg_ctl', 'postgres', 'initdb', 'docker', 'winget', 'choco', 'wsl') {
  $c = Get-Command $n -ErrorAction SilentlyContinue
  if ($c) { Write-Output ("{0} -> {1}" -f $n, $c.Source) } else { Write-Output ("{0} -> not found" -f $n) }
}

Write-Output '=== Install directories ==='
foreach ($d in @(
  'C:\Program Files\PostgreSQL',
  'C:\Program Files (x86)\PostgreSQL',
  'C:\ProgramData\chocolatey\lib\postgresql',
  'C:\Program Files\Docker',
  'C:\Program Files\Docker\Docker',
  'C:\Users\9823a\AppData\Local\Docker',
  'C:\Users\9823a\scoop\apps'
)) {
  if (Test-Path $d) {
    Write-Output ("FOUND: {0}" -f $d)
    Get-ChildItem $d -Name -ErrorAction SilentlyContinue | Select-Object -First 10 | ForEach-Object {
      Write-Output ("    " + $_)
    }
  }
}

Write-Output '=== docker contexts ==='
$dc = Get-Command docker -ErrorAction SilentlyContinue
if ($dc) {
  try { docker context ls 2>&1 | ForEach-Object { Write-Output ("    " + $_) } } catch { Write-Output '    docker context failed' }
}
