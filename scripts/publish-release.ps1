param(
  [string]$Tag = 'v0.1.0',
  [string]$Repo = 'josecortesmo/cuntienda'
)

$ErrorActionPreference = 'Stop'

if (-not $env:GITHUB_TOKEN) {
  throw 'Define GITHUB_TOKEN (token de GitHub con permiso de escritura en el repositorio) antes de ejecutar.'
}

$root = Split-Path -Parent $PSScriptRoot
$artifacts = @(
  (Join-Path $root 'apps\desktop\release\CUNTienda-0.1.0-Windows-x64.exe'),
  (Join-Path $root 'apps\mobile\android\app\build\outputs\apk\debug\app-debug.apk')
)

foreach ($file in $artifacts) {
  if (-not (Test-Path $file)) {
    throw "No existe el artefacto: $file. Genera primero el instalador o el APK."
  }
}

$headers = @{
  Authorization          = "Bearer $($env:GITHUB_TOKEN)"
  Accept                 = 'application/vnd.github+json'
  'X-GitHub-Api-Version' = '2022-11-28'
}

$body = @{
  tag_name   = $Tag
  name       = "CUNTienda $Tag - ACA Calidad de Software"
  body       = 'Instalador de Windows (.exe) y APK de Android (.apk) para descarga directa.'
  draft      = $false
  prerelease = $false
} | ConvertTo-Json

$release = Invoke-RestMethod -Method Post -Uri "https://api.github.com/repos/$Repo/releases" -Headers $headers -Body $body -ContentType 'application/json'
Write-Host "Release creada: $($release.html_url)"

foreach ($file in $artifacts) {
  $name = Split-Path -Leaf $file
  $uri = "https://uploads.github.com/repos/$Repo/releases/$($release.id)/assets?name=$([uri]::EscapeDataString($name))"
  $asset = Invoke-RestMethod -Method Post -Uri $uri -Headers $headers -ContentType 'application/octet-stream' -InFile $file
  Write-Host "Subido: $($asset.name) ($([Math]::Round($asset.size / 1MB, 2)) MB) -> $($asset.browser_download_url)"
}
