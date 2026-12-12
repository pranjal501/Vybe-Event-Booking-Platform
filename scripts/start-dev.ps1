$ErrorActionPreference = 'Stop'

$rootDir = Split-Path -Parent $PSScriptRoot
$backendDir = Join-Path $rootDir 'backend'
$frontendDir = Join-Path $rootDir 'frontend'

Write-Host '=== VYBE Local Startup ===' -ForegroundColor Green

$pgService = Get-Service -Name 'postgresql-x64-19' -ErrorAction SilentlyContinue
if ($null -eq $pgService) {
  Write-Host 'Warning: Service postgresql-x64-19 not found. Checking port 5432...' -ForegroundColor Yellow
} elseif ($pgService.Status -ne 'Running') {
  Write-Host 'PostgreSQL service is stopped. Run in Administrator PowerShell: net start postgresql-x64-19' -ForegroundColor Red
  exit 1
}

$port5432 = Get-NetTCPConnection -LocalPort 5432 -ErrorAction SilentlyContinue
if (-not $port5432) {
  Write-Host 'Port 5432 is not listening. Verify PostgreSQL is running.' -ForegroundColor Red
  exit 1
}

$backendListening = Get-NetTCPConnection -LocalPort 4000 -State Listen -ErrorAction SilentlyContinue
if ($backendListening) {
  try {
    $health = Invoke-RestMethod -Uri 'http://127.0.0.1:4000/api/health' -TimeoutSec 3
    if ($health.success) {
      Write-Host 'Reusing healthy VYBE backend already running on http://127.0.0.1:4000' -ForegroundColor Cyan
    }
  } catch {
    Write-Host 'Port 4000 is occupied by another process. Free port 4000 or set PORT in backend/.env and frontend/.env.' -ForegroundColor Red
    exit 1
  }
} else {
  Write-Host 'Starting VYBE backend on http://127.0.0.1:4000...' -ForegroundColor Cyan
  Start-Process -FilePath 'npm.cmd' -ArgumentList 'run', 'dev' -WorkingDirectory $backendDir
}

$frontendListening = Get-NetTCPConnection -LocalPort 5173 -State Listen -ErrorAction SilentlyContinue
if ($frontendListening) {
  Write-Host 'Frontend Vite server already listening on http://localhost:5173' -ForegroundColor Cyan
} else {
  Write-Host 'Starting VYBE frontend on http://localhost:5173...' -ForegroundColor Cyan
  Start-Process -FilePath 'npm.cmd' -ArgumentList 'run', 'dev' -WorkingDirectory $frontendDir
}

Write-Host 'VYBE is ready at http://localhost:5173' -ForegroundColor Green
