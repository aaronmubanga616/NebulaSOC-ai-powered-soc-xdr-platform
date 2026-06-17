param(
    [switch]$RestartBackend
)

$ErrorActionPreference = "Stop"

Write-Host "NebulaSOC Stage 3 route diagnostic v2" -ForegroundColor Cyan
Write-Host "Current directory: $((Get-Location).Path)" -ForegroundColor DarkGray

if (-not (Test-Path ".\app\main.py")) {
    Write-Host ""
    Write-Host "ERROR: app\main.py was not found." -ForegroundColor Red
    Write-Host "Run this script from the backend folder." -ForegroundColor Yellow
    exit 1
}

$python = $null

if (Test-Path ".\.venv\Scripts\python.exe") {
    $python = (Resolve-Path ".\.venv\Scripts\python.exe").Path
} elseif (Get-Command python -ErrorAction SilentlyContinue) {
    $python = "python"
} elseif (Get-Command py -ErrorAction SilentlyContinue) {
    $python = "py"
}

if (-not $python) {
    Write-Host "ERROR: Python was not found." -ForegroundColor Red
    exit 1
}

Write-Host ""
Write-Host "Checking Stage 3 files..." -ForegroundColor Cyan

$requiredFiles = @(
    ".\app\api\detections.py",
    ".\app\detection\engine.py",
    ".\app\detection\__init__.py"
)

$missingFiles = @()

foreach ($file in $requiredFiles) {
    if (Test-Path $file) {
        Write-Host "OK: $file" -ForegroundColor Green
    } else {
        Write-Host "MISSING: $file" -ForegroundColor Red
        $missingFiles += $file
    }
}

if ($missingFiles.Count -gt 0) {
    Write-Host ""
    Write-Host "Stage 3 backend files are incomplete." -ForegroundColor Yellow
    exit 1
}

$tempPython = Join-Path $env:TEMP "nebula_stage3_route_check.py"

@'
import sys
from pathlib import Path

try:
    import app.main as module
except Exception:
    import traceback
    traceback.print_exc()
    sys.exit(10)

print(f"LOADED_MAIN={Path(module.__file__).resolve()}")
print("REGISTERED_ROUTES:")

paths = set()

for route in module.app.routes:
    methods = ",".join(sorted(getattr(route, "methods", []) or []))
    path = getattr(route, "path", "")
    paths.add(path)
    print(f"{methods:22} {path}")

required = {
    "/api/v1/detections/rules",
    "/api/v1/detections/sample-events",
    "/api/v1/detections/evaluate",
}

missing = sorted(required - paths)

if missing:
    print("")
    print("MISSING_DETECTION_ROUTES:")
    for path in missing:
        print(path)
    sys.exit(20)

print("")
print("DETECTION_ROUTES_OK")
'@ | Set-Content -Path $tempPython -Encoding UTF8

Write-Host ""
Write-Host "Importing app.main and listing registered routes..." -ForegroundColor Cyan

& $python $tempPython
$status = $LASTEXITCODE

Remove-Item $tempPython -Force -ErrorAction SilentlyContinue

if ($status -eq 10) {
    Write-Host ""
    Write-Host "Python could not import app.main. Read the traceback above." -ForegroundColor Red
    exit 10
}

if ($status -eq 20) {
    Write-Host ""
    Write-Host "The detection files exist, but app\main.py has not registered their router." -ForegroundColor Red
    Write-Host ""
    Write-Host "Add this import near the top of app\main.py:" -ForegroundColor Yellow
    Write-Host "from app.api.detections import router as detections_router"
    Write-Host ""
    Write-Host "Add this after app = FastAPI(...):" -ForegroundColor Yellow
    Write-Host @'
app.include_router(
    detections_router,
    prefix="/api/v1/detections",
    tags=["detections"],
)
'@
    exit 20
}

if ($status -ne 0) {
    Write-Host "Unexpected diagnostic failure. Exit code: $status" -ForegroundColor Red
    exit $status
}

Write-Host ""
Write-Host "Detection routes are registered in the imported FastAPI app." -ForegroundColor Green

$listener = Get-NetTCPConnection -LocalPort 8000 -State Listen -ErrorAction SilentlyContinue

if ($listener) {
    $processIds = $listener | Select-Object -ExpandProperty OwningProcess -Unique

    foreach ($processId in $processIds) {
        $process = Get-Process -Id $processId -ErrorAction SilentlyContinue

        if ($process) {
            Write-Host "Port 8000 is used by PID $processId ($($process.ProcessName))." -ForegroundColor Yellow
        }
    }
} else {
    Write-Host "Nothing is currently listening on port 8000." -ForegroundColor DarkYellow
}

if ($RestartBackend) {
    Write-Host ""
    Write-Host "Stopping existing process on port 8000..." -ForegroundColor Cyan

    if ($listener) {
        $listener |
            Select-Object -ExpandProperty OwningProcess -Unique |
            ForEach-Object {
                Stop-Process -Id $_ -Force -ErrorAction SilentlyContinue
            }

        Start-Sleep -Seconds 1
    }

    Write-Host "Starting the correct FastAPI app..." -ForegroundColor Cyan
    & $python -m uvicorn app.main:app --reload --app-dir . --host 127.0.0.1 --port 8000
} else {
    Write-Host ""
    Write-Host "To restart the correct backend, run:" -ForegroundColor Cyan
    Write-Host ".\DIAGNOSE_STAGE3_ROUTES_V2.ps1 -RestartBackend"
}
