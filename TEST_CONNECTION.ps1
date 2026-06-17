$ErrorActionPreference = "Stop"

$baseUrl = "http://127.0.0.1:8000"

Write-Host "Testing NebulaSOC health endpoint..." -ForegroundColor Cyan
$health = Invoke-RestMethod -Uri "$baseUrl/health" -Method Get
$health | ConvertTo-Json -Depth 5

Write-Host "`nTesting login endpoint..." -ForegroundColor Cyan
$body = @{
    email = "analyst@nebulasoc.com"
    password = "Nebula123!"
} | ConvertTo-Json

$login = Invoke-RestMethod `
    -Uri "$baseUrl/api/v1/auth/login" `
    -Method Post `
    -ContentType "application/json" `
    -Body $body

Write-Host "Login test passed." -ForegroundColor Green
Write-Host "User: $($login.user.email)" -ForegroundColor Green
Write-Host "Token received: $([bool]$login.access_token)" -ForegroundColor Green
