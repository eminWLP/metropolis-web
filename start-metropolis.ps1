param(
  [switch]$NoBrowser,
  [switch]$NoPause
)

$ErrorActionPreference = "Stop"
$projectRoot = Split-Path -Parent $MyInvocation.MyCommand.Path
$webUrl = "http://localhost:5173"
$serverHealthUrl = "http://127.0.0.1:8787/health"
$webProcess = $null
$serverProcess = $null

function Test-WebReady {
  try {
    $response = Invoke-WebRequest -Uri $webUrl -TimeoutSec 8 -UseBasicParsing
    return $response.StatusCode -eq 200 -and $response.Content.Contains("Metropolis Web")
  } catch { return $false }
}

function Test-GameReady {
  try {
    $health = Invoke-RestMethod -Uri $serverHealthUrl -TimeoutSec 8
    return $health.status -eq "ok" -and $health.protocolVersion -eq 1
  } catch { return $false }
}

try {
  Set-Location -LiteralPath $projectRoot
  if (-not (Get-Command node.exe -ErrorAction SilentlyContinue)) { throw "Node.js bulunamadı; önce ücretsiz Node.js LTS sürümünü kurun." }
  if (-not (Get-Command npm.cmd -ErrorAction SilentlyContinue)) { throw "npm bulunamadı; Node.js kurulumunu denetleyin." }

  $requiredTools = @("node_modules/.bin/vite.cmd", "node_modules/.bin/tsx.cmd")
  if (@($requiredTools | Where-Object { -not (Test-Path -LiteralPath (Join-Path $projectRoot $_)) }).Count -gt 0) {
    Write-Host "Proje bağımlılıkları package-lock.json üzerinden kuruluyor..."
    & npm.cmd ci
    if ($LASTEXITCODE -ne 0) { throw "npm ci başarısız oldu (kod $LASTEXITCODE)." }
  }

  if (-not (Test-WebReady)) {
    $webCommand = "title Metropolis Web - oyun arayuzu & npm run dev -- --host 127.0.0.1 --port 5173 --strictPort"
    $webProcess = Start-Process -FilePath $env:ComSpec -ArgumentList @("/k", $webCommand) -WorkingDirectory $projectRoot -PassThru
  }
  if (-not (Test-GameReady)) {
    $serverCommand = "title Metropolis Web - online sunucu & npm run server"
    $serverProcess = Start-Process -FilePath $env:ComSpec -ArgumentList @("/k", $serverCommand) -WorkingDirectory $projectRoot -PassThru
  }

  $deadline = (Get-Date).AddSeconds(45)
  do {
    $webReady = Test-WebReady
    $serverReady = Test-GameReady
    if ($webReady -and $serverReady) { break }
    Start-Sleep -Milliseconds 500
  } while ((Get-Date) -lt $deadline)

  if (-not $webReady) { throw "Web arayüzü 45 saniyede başlamadı. Arayüz konsolundaki hatayı kontrol edin." }
  if (-not $serverReady) { throw "Online sunucu 45 saniyede başlamadı. Sunucu konsolundaki hatayı kontrol edin." }

  Write-Host "Metropolis Web hazır: $webUrl"
  Write-Host "Online sunucu hazır: ws://localhost:8787/multiplayer"
  Write-Host "Sunucuları kapatmak için açılan iki konsol penceresini kapatın."
  if (-not $NoBrowser) { Start-Process $webUrl }
} catch {
  Write-Host "Başlatma hatası: $($_.Exception.Message)" -ForegroundColor Red
  if (-not $NoPause) { Read-Host "Kapatmak için Enter'a basın" }
  exit 1
}
