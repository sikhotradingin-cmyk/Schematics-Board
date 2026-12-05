# Stop whatever is serving port 3000, clear stale Next.js artefacts, and
# report the port state. Used after running `next build` alongside `next dev`,
# which leaves .next in an inconsistent state.
$ErrorActionPreference = 'SilentlyContinue'

Write-Output '=== Processes listening on port 3000 ==='
$connections = Get-NetTCPConnection -LocalPort 3000 -State Listen
if ($connections) {
  $pids = $connections | Select-Object -ExpandProperty OwningProcess -Unique
  foreach ($procId in $pids) {
    $proc = Get-Process -Id $procId
    if ($proc) {
      Write-Output ("  stopping PID {0} ({1})" -f $procId, $proc.ProcessName)
      Stop-Process -Id $procId -Force
    }
  }
  Start-Sleep -Seconds 2
} else {
  Write-Output '  nothing listening on 3000'
}

Write-Output ''
Write-Output '=== Clearing .next ==='
if (Test-Path '.next') {
  Remove-Item -Recurse -Force '.next'
  Write-Output '  .next removed'
} else {
  Write-Output '  .next not present'
}

Write-Output ''
Write-Output '=== Port 3000 after cleanup ==='
$still = Get-NetTCPConnection -LocalPort 3000 -State Listen
if ($still) { Write-Output '  STILL IN USE' } else { Write-Output '  free' }
