$ErrorActionPreference = "Stop"

Write-Host "Starting NebulaSOC production-like stack..." -ForegroundColor Cyan

if (-not (Test-Path ".\infra\docker\docker-compose.prod.yml")) {
    Write-Host "Run this script from the AI-SOC-PLATFORM project root." -ForegroundColor Red
    exit 1
}

if (-not (Test-Path ".\.env.production")) {
    if (Test-Path ".\.env.production.example") {
        Copy-Item ".\.env.production.example" ".\.env.production"
        Write-Host "Created .env.production from .env.production.example" -ForegroundColor Yellow
        Write-Host "Edit .env.production secrets before real deployment." -ForegroundColor Yellow
    } else {
        Write-Host ".env.production.example not found." -ForegroundColor Red
        exit 1
    }
}

docker compose -f infra/docker/docker-compose.prod.yml --env-file .env.production up -d --build

Write-Host ""
Write-Host "NebulaSOC is starting." -ForegroundColor Green
Write-Host "Frontend through Nginx: http://localhost:8080"
Write-Host "Swagger through Nginx:  http://localhost:8080/docs"
Write-Host "Backend direct:         http://127.0.0.1:8000"
Write-Host ""
Write-Host "Run .\CHECK_PROD.ps1 after 60-90 seconds."
