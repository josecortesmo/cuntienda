<#
.SYNOPSIS
  Levanta SonarQube y ejecuta el analisis de una o de todas las aplicaciones.

.EXAMPLE
  .\sonar.ps1
  .\sonar.ps1 -App web
  .\sonar.ps1 -App desktop -NoBrowser
#>
param(
  [ValidateSet('all', 'api', 'web', 'mobile', 'desktop')]
  [string]$App = 'all',

  [switch]$NoBrowser
)

$ErrorActionPreference = 'Stop'

$root = Split-Path -Parent $MyInvocation.MyCommand.Path
Set-Location $root

$envFile = Join-Path $root '.env.sonar'
if (-not (Test-Path $envFile)) {
  $password = -join (1..24 | ForEach-Object { '{0:x}' -f (Get-Random -Maximum 16) })
  "SONAR_DB_PASSWORD=$password" | Set-Content -Encoding ascii $envFile
  Write-Host 'Creado .env.sonar con un password nuevo.'
}

Write-Host '[sonar] Levantando servidor...'
docker compose --env-file .env.sonar -f docker-compose.sonar.yml up -d | Out-Null

$up = $false
for ($i = 0; $i -lt 40; $i++) {
  $status = curl.exe -s --max-time 5 http://127.0.0.1:9000/api/system/status 2>$null
  if ($status -and $status -match '"status":"UP"') { $up = $true; break }
  Start-Sleep -Seconds 5
}

if (-not $up) {
  throw 'SonarQube no llego a UP. Revisa: docker logs cuntienda-sonarqube'
}

$tokenLine = Get-Content $envFile | Where-Object { $_ -match '^SONAR_TOKEN=' }
if (-not $tokenLine) {
  throw 'Falta SONAR_TOKEN en .env.sonar. Genera el token en http://localhost:9000/account/security y agregalo como SONAR_TOKEN=...'
}

$env:SONAR_TOKEN = ($tokenLine -split '=', 2)[1]

$bash = 'C:\Program Files\Git\bin\bash.exe'
if (-not (Test-Path $bash)) { throw 'No se encontro Git Bash en C:\Program Files\Git\bin\bash.exe' }

Write-Host "[sonar] Analizando: $App"
if ($App -eq 'all') {
  & $bash scripts/sonar-scan.sh
} else {
  & $bash scripts/sonar-scan.sh $App
}

if ($LASTEXITCODE -ne 0) {
  throw "El escaneo termino con codigo $LASTEXITCODE"
}

if (-not $NoBrowser) {
  $url = if ($App -eq 'all') {
    'http://localhost:9000/projects'
  } else {
    "http://localhost:9000/dashboard?id=cuntienda-$App"
  }
  Start-Process $url
}
