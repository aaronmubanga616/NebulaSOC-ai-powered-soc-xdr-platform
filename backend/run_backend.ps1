$ErrorActionPreference = "Stop"
Set-Location $PSScriptRoot

Write-Host "Starting NebulaSOC backend..." -ForegroundColor Cyan

function Find-PythonCommand {
    $candidates = @("py", "python", "python3")

    foreach ($candidate in $candidates) {
        try {
            $null = & $candidate --version 2>&1
            if ($LASTEXITCODE -eq 0) {
                return $candidate
            }
        }
        catch {
            continue
        }
    }

    return $null
}

$pythonCommand = Find-PythonCommand
if (-not $pythonCommand) {
    Write-Host "Python 3.11 or newer was not found in PATH." -ForegroundColor Red
    Write-Host "Install Python, reopen PowerShell, then run this script again." -ForegroundColor Yellow
    exit 1
}

$venvPython = Join-Path $PSScriptRoot ".venv\Scripts\python.exe"

if (-not (Test-Path $venvPython)) {
    if (Test-Path ".venv") {
        Remove-Item -Recurse -Force ".venv"
    }

    Write-Host "Creating virtual environment with $pythonCommand..." -ForegroundColor Cyan
    & $pythonCommand -m venv .venv

    if ($LASTEXITCODE -ne 0 -or -not (Test-Path $venvPython)) {
        Write-Host "Virtual environment creation failed." -ForegroundColor Red
        exit 1
    }
}

Write-Host "Installing backend dependencies..." -ForegroundColor Cyan
& $venvPython -m pip install --upgrade pip
& $venvPython -m pip install -r requirements.txt

if (-not (Test-Path ".env")) {
    Copy-Item ".env.example" ".env"
}

Write-Host "Backend: http://127.0.0.1:8000" -ForegroundColor Green
Write-Host "Swagger: http://127.0.0.1:8000/docs" -ForegroundColor Green
Write-Host "Leave this PowerShell window open." -ForegroundColor Yellow

& $venvPython -m uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
