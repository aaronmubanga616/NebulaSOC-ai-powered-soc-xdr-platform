$ErrorActionPreference = "Continue"
Write-Host "Checking NebulaSOC production-like stack..." -ForegroundColor Cyan

Write-Host "`nDocker containers:" -ForegroundColor Yellow
docker compose -f infra/docker/docker-compose.prod.yml --env-file .env.production ps

Write-Host "`nBackend health:" -ForegroundColor Yellow
try {
    Invoke-RestMethod "http://127.0.0.1:8001/health" | ConvertTo-Json -Depth 8
} catch {
    try {
        Invoke-RestMethod "http://127.0.0.1:8001/api/v1/security/health" | ConvertTo-Json -Depth 8
    } catch {
        Write-Host "Backend health check failed: $($_.Exception.Message)" -ForegroundColor Red
    }
}

Write-Host "`nNginx frontend:" -ForegroundColor Yellow
try {
    $response = Invoke-WebRequest "http://localhost:8081" -UseBasicParsing
    Write-Host "Frontend status: $($response.StatusCode)" -ForegroundColor Green
} catch {
    Write-Host "Frontend check failed: $($_.Exception.Message)" -ForegroundColor Red
}

Write-Host "`nOpenSearch:" -ForegroundColor Yellow
try { Invoke-RestMethod "http://127.0.0.1:9201/_cluster/health" | ConvertTo-Json -Depth 8 }
catch { Write-Host "OpenSearch check failed: $($_.Exception.Message)" -ForegroundColor Red }

Write-Host "`nQdrant:" -ForegroundColor Yellow
try { Invoke-RestMethod "http://127.0.0.1:6335/healthz" | ConvertTo-Json -Depth 8 }
catch { Write-Host "Qdrant check failed: $($_.Exception.Message)" -ForegroundColor Red }

Write-Host "`nRedis:" -ForegroundColor Yellow
docker exec nebulasoc-redis redis-cli ping

Write-Host "`nPostgreSQL:" -ForegroundColor Yellow
docker exec nebulasoc-postgres pg_isready -U nebulasoc -d nebulasoc
