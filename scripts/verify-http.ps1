# Verify every public route and API endpoint over HTTP against the dev server.
$ErrorActionPreference = 'SilentlyContinue'
$base = 'http://localhost:3000'

Write-Output ("=== Waiting for dev server at {0} ===" -f $base)

$ready = $false
for ($i = 1; $i -le 40; $i++) {
  try {
    $r = Invoke-WebRequest -Uri $base -UseBasicParsing -TimeoutSec 5
    if ($r.StatusCode -eq 200) { $ready = $true; break }
  } catch { }
  Start-Sleep -Seconds 2
}

if (-not $ready) {
  Write-Output 'RESULT: dev_server_not_reachable'
  exit 2
}
Write-Output 'Dev server is responding.'

Write-Output ''
Write-Output '=== Page routes ==='
$routes = @(
  @{ Path = '/'; Name = 'Home' },
  @{ Path = '/pricing'; Name = 'Pricing' },
  @{ Path = '/download'; Name = 'Download' },
  @{ Path = '/privacy-policy'; Name = 'Privacy Policy' },
  @{ Path = '/terms-and-conditions'; Name = 'Terms & Conditions' },
  @{ Path = '/refund-policy'; Name = 'Refund Policy' },
  @{ Path = '/checkout/cancel'; Name = 'Checkout Cancel' },
  @{ Path = '/sitemap.xml'; Name = 'Sitemap' },
  @{ Path = '/robots.txt'; Name = 'Robots' },
  @{ Path = '/this-does-not-exist'; Name = '404 page' }
)

foreach ($route in $routes) {
  try {
    $resp = Invoke-WebRequest -Uri ($base + $route.Path) -UseBasicParsing -TimeoutSec 15
    $codes = [int]$resp.StatusCode
    $len = $resp.RawContentLength
    Write-Output ("  [{0}] {1,-26} {2,-24} bytes={3}" -f $codes, $route.Path, $route.Name, $len)
  } catch {
    $status = $_.Exception.Response.StatusCode.value__
    if (-not $status) { $status = 'ERR' }
    Write-Output ("  [{0}] {1,-26} {2,-24} {3}" -f $status, $route.Path, $route.Name, $_.Exception.Message)
  }
}

Write-Output ''
Write-Output '=== API: health ==='
try {
  $h = Invoke-WebRequest -Uri ($base + '/api/health') -UseBasicParsing -TimeoutSec 20
  Write-Output ("  status=" + [int]$h.StatusCode)
  Write-Output ("  body=" + $h.Content)
} catch {
  Write-Output ("  error: " + $_.Exception.Message)
}

Write-Output ''
Write-Output '=== API: checkout rejects a bad plan ==='
try {
  $body = '{"planCode":"NINE_MONTH","email":"not-an-email"}'
  $b = Invoke-WebRequest -Uri ($base + '/api/checkout') -Method POST -Body $body -ContentType 'application/json' -UseBasicParsing -TimeoutSec 20
  Write-Output ("  unexpected success: " + $b.StatusCode)
} catch {
  $status = $_.Exception.Response.StatusCode.value__
  $reader = New-Object System.IO.StreamReader($_.Exception.Response.GetResponseStream())
  $text = $reader.ReadToEnd()
  Write-Output ("  status=" + $status)
  Write-Output ("  body=" + $text)
}

Write-Output ''
Write-Output '=== API: checkout creates a sandbox order ==='
try {
  $body = '{"planCode":"SIX_MONTH","email":"browser.test@schematicsboard.test","name":"Browser Test"}'
  $c = Invoke-WebRequest -Uri ($base + '/api/checkout') -Method POST -Body $body -ContentType 'application/json' -UseBasicParsing -TimeoutSec 25
  Write-Output ("  status=" + [int]$c.StatusCode)
  Write-Output ("  body=" + $c.Content)
} catch {
  Write-Output ("  error: " + $_.Exception.Message)
}
