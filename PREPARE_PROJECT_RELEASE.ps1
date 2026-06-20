$ErrorActionPreference = "Stop"

Write-Host "Preparing NebulaSOC portfolio release..." -ForegroundColor Cyan

if (-not (Test-Path ".\package.json")) {
    Write-Host "Run this from the AI-SOC-PLATFORM project root." -ForegroundColor Red
    exit 1
}

if (Test-Path ".\README.md") {
    Copy-Item ".\README.md" ".\README.md.before-stage13.bak" -Force
    Write-Host "Backed up README.md to README.md.before-stage13.bak" -ForegroundColor DarkGray
}

if (Test-Path ".\README_NEBULASOC.md") {
    Copy-Item ".\README_NEBULASOC.md" ".\README.md" -Force
    Write-Host "README.md updated." -ForegroundColor Green
} else {
    Write-Host "README_NEBULASOC.md not found. Copy it from the ZIP first." -ForegroundColor Yellow
}

if (-not (Test-Path ".\.env.example")) {
    Write-Host ".env.example missing." -ForegroundColor Yellow
} else {
    Write-Host ".env.example exists." -ForegroundColor Green
}

if (-not (Test-Path ".\.gitignore")) {
    Write-Host ".gitignore missing." -ForegroundColor Yellow
} else {
    Write-Host ".gitignore exists." -ForegroundColor Green
}

Write-Host ""
Write-Host "Checking for risky files that should not be committed..." -ForegroundColor Yellow

$risky = @(
    ".env",
    ".env.local",
    ".env.production",
    "backend\.env",
    "frontend\.env",
    "evidence"
)

foreach ($item in $risky) {
    if (Test-Path $item) {
        Write-Host "Do not commit: $item" -ForegroundColor Red
    }
}

Write-Host ""
Write-Host "Portfolio release files prepared." -ForegroundColor Green
Write-Host "Next:"
Write-Host "1. Add screenshots to docs/screenshots"
Write-Host "2. Run .\VERIFY_PORTFOLIO_READY.ps1"
Write-Host "3. Run git status before committing"
