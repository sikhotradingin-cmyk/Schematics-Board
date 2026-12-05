# Confirm the pricing page renders USD prices and that INR stays hidden while
# NEXT_PUBLIC_ENABLE_INR_PRICING is false.
$ErrorActionPreference = 'Stop'

$pricing = Invoke-WebRequest -Uri 'http://localhost:3000/pricing' -UseBasicParsing -TimeoutSec 30
$html = $pricing.Content

Write-Output ("pricing_status=" + [int]$pricing.StatusCode)
Write-Output ("bytes=" + $html.Length)

$checks = @{
  'USD 20 price'        = '\$20'
  'USD 200 price'       = '\$200'
  '6-Month plan name'   = '6-Month Access'
  'Lifetime plan name'  = 'Lifetime Access'
  'comparison table'    = 'Side-by-side plan details'
}

foreach ($key in $checks.Keys) {
  $pattern = $checks[$key]
  if ($html -match $pattern) { Write-Output ("  found : " + $key) }
  else { Write-Output ("  MISSING: " + $key) }
}

if ($html -match '1,900') {
  Write-Output '  INR LEAK: INR price is visible while the flag is false'
} else {
  Write-Output '  INR hidden as expected (flag is false)'
}

$health = Invoke-WebRequest -Uri 'http://localhost:3000/api/health' -UseBasicParsing -TimeoutSec 30
Write-Output ("health_status=" + [int]$health.StatusCode)
if ($health.Content -match '"status":"ok"') {
  Write-Output '  health: fully ok'
} elseif ($health.Content -match '"status":"ok_with_warnings"') {
  Write-Output '  health: ok with warnings (download URL pending — expected)'
} else {
  Write-Output '  health: unexpected status'
}
