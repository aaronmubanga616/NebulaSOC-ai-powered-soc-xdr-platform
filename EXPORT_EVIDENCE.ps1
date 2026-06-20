$ErrorActionPreference = "Continue"
$timestamp = Get-Date -Format "yyyyMMdd-HHmmss"
$outDir = ".\evidence\nebulasoc-$timestamp"
New-Item -ItemType Directory -Path $outDir -Force | Out-Null
Write-Host "Exporting NebulaSOC evidence to $outDir" -ForegroundColor Cyan
docker compose -f infra/docker/docker-compose.prod.yml --env-file .env.production ps > "$outDir\docker-ps.txt"
docker compose -f infra/docker/docker-compose.prod.yml --env-file .env.production logs --tail=200 backend > "$outDir\backend-logs.txt"
docker compose -f infra/docker/docker-compose.prod.yml --env-file .env.production logs --tail=200 frontend > "$outDir\frontend-logs.txt"
docker compose -f infra/docker/docker-compose.prod.yml --env-file .env.production logs --tail=200 nginx > "$outDir\nginx-logs.txt"
try { Invoke-RestMethod "http://localhost:8081/health" | ConvertTo-Json -Depth 12 > "$outDir\health.json" } catch {}
try { Invoke-RestMethod "http://localhost:8081/api/v1/ops/status" | ConvertTo-Json -Depth 12 > "$outDir\ops-status.json" } catch {}
try { Invoke-RestMethod "http://localhost:8081/api/v1/ops/health/deep" | ConvertTo-Json -Depth 12 > "$outDir\ops-deep-health.json" } catch {}
try { .\SMOKE_TEST_PROD.ps1 *> "$outDir\smoke-test.txt" } catch {}
$zipPath = ".\evidence\nebulasoc-$timestamp.zip"
if (Test-Path $zipPath) { Remove-Item $zipPath -Force }
Compress-Archive -Path "$outDir\*" -DestinationPath $zipPath
Write-Host "Evidence ZIP created:" -ForegroundColor Green
Write-Host $zipPath
