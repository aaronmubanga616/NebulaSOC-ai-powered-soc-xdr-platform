$ErrorActionPreference = "Stop"

Write-Host "Testing NebulaSOC storage services..." -ForegroundColor Cyan

Write-Host "`nDocker containers:" -ForegroundColor Yellow
docker ps --format "table {{.Names}}\t{{.Status}}\t{{.Ports}}"

Write-Host "`nPostgreSQL TCP port:" -ForegroundColor Yellow
Test-NetConnection 127.0.0.1 -Port 5432 |
    Select-Object ComputerName, RemotePort, TcpTestSucceeded

Write-Host "`nNebulaSOC storage API:" -ForegroundColor Yellow
try {
    $health = Invoke-RestMethod `
        -Uri "http://127.0.0.1:8000/api/v1/storage/health" `
        -Method Get

    $health | ConvertTo-Json -Depth 8
} catch {
    Write-Host $_.Exception.Message -ForegroundColor Red
    exit 1
}
