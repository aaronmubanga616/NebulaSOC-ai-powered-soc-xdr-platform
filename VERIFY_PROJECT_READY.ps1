$ErrorActionPreference = "Continue"

Write-Host "Verifying NebulaSOC portfolio readiness..." -ForegroundColor Cyan

$requiredFiles = @(
    "README.md",
    ".gitignore",
    ".env.example",
    "docs\PORTFOLIO_CASE_STUDY.md",
    "docs\DEMO_SCRIPT.md",
    "docs\GITHUB_RELEASE_CHECKLIST.md",
    "docs\ARCHITECTURE.md",
    "docs\DEPLOYMENT_GUIDE.md",
    "docs\TROUBLESHOOTING.md",
    "docs\INTERVIEW_TALK_TRACK.md"
)

$missing = 0

foreach ($file in $requiredFiles) {
    if (Test-Path $file) {
        Write-Host "OK      $file" -ForegroundColor Green
    } else {
        Write-Host "MISSING $file" -ForegroundColor Red
        $missing += 1
    }
}

Write-Host ""
Write-Host "Checking risky secret files..." -ForegroundColor Yellow

$riskyFiles = @(
    ".env",
    ".env.local",
    ".env.production"
)

foreach ($file in $riskyFiles) {
    if (Test-Path $file) {
        Write-Host "PRIVATE $file exists. Keep it local, do not commit it." -ForegroundColor Yellow
    }
}

Write-Host ""
Write-Host "Running production smoke test if available..." -ForegroundColor Cyan

if (Test-Path ".\SMOKE_TEST_PROD.ps1") {
    .\SMOKE_TEST_PROD.ps1
} else {
    Write-Host "SMOKE_TEST_PROD.ps1 not found." -ForegroundColor Yellow
}

Write-Host ""

if ($missing -eq 0) {
    Write-Host "Portfolio readiness check completed." -ForegroundColor Green
} else {
    Write-Host "$missing required file(s) missing." -ForegroundColor Red
}
