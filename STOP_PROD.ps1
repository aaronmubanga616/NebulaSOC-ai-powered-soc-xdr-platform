$ErrorActionPreference = "Stop"
Write-Host "Stopping NebulaSOC production-like stack..." -ForegroundColor Cyan
docker compose -f infra/docker/docker-compose.prod.yml --env-file .env.production down
Write-Host "Stopped." -ForegroundColor Green
