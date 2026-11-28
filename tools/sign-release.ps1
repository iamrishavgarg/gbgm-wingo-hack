param(
  [string]$Root = 'C:\Users\RISHAV GARG\Projects\_hacks\gbgm-wingo-hack'
)

$ErrorActionPreference = 'Stop'
$envFile = Join-Path $Root 'release\signing.env'
if (-not (Test-Path $envFile)) { throw "Missing $envFile" }

$cfg = @{}
foreach ($line in Get-Content $envFile) {
  if ($line -match '^\s*([A-Za-z0-9_]+)\s*=\s*(.*?)\s*$') { $cfg[$Matches[1]] = $Matches[2] }
}
$pass  = $cfg['storepass']
$key   = $cfg['keypass']
$alias = $cfg['alias']
$ks    = $cfg['keystore']
if (-not $pass -or -not $key -or -not $ks) { throw 'signing.env is incomplete' }

$sdk      = 'C:\Users\RISHAV GARG\AppData\Local\Android\Sdk\build-tools\35.0.0'
$dist     = Join-Path $Root 'dist'
$unsigned = Join-Path $dist 'GBGM-Wingo-Pro-unsigned.apk'
$aligned  = Join-Path $dist 'GBGM-Wingo-Pro-aligned.apk'
$final    = Join-Path $dist 'GBGM-Wingo-Pro-v1.1.apk'

if (-not (Test-Path $unsigned)) { throw "Build first: $unsigned missing" }
if (Test-Path $aligned)  { Remove-Item $aligned -Force }
if (Test-Path "$aligned.idsig") { Remove-Item "$aligned.idsig" -Force }

& "$sdk\zipalign.exe" -f 4 $unsigned $aligned
if ($LASTEXITCODE -ne 0) { throw 'zipalign failed' }

& "$sdk\apksigner.bat" sign `
  --ks $ks --ks-pass "pass:$pass" --key-pass "pass:$key" `
  --v1-signing-enabled true --v2-signing-enabled true --v3-signing-enabled true `
  $aligned
if ($LASTEXITCODE -ne 0) { throw 'apksigner failed' }

Copy-Item $aligned $final -Force
Write-Host "Signed -> $final"
Write-Host "SHA256  $((Get-FileHash $final -Algorithm SHA256).Hash)"
