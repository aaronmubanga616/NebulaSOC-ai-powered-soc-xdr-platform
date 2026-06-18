$ErrorActionPreference = "Stop"

$apiFile = ".\src\lib\api.ts"

if (-not (Test-Path $apiFile)) {
    Write-Host "ERROR: src\lib\api.ts was not found." -ForegroundColor Red
    Write-Host "Run this script from the AI-SOC-PLATFORM project root." -ForegroundColor Yellow
    exit 1
}

$backup = "$apiFile.api-prefix.bak"
Copy-Item $apiFile $backup -Force

$content = Get-Content $apiFile -Raw

$pattern = '(?ms)^export\s+const\s+API_BASE_URL\s*=\s*.*?;\s*'

$replacement = @'
const rawApiBaseUrl =
  process.env.NEXT_PUBLIC_API_URL ?? "http://127.0.0.1:8000";

export const API_BASE_URL = rawApiBaseUrl
  .replace(/\/+$/, "")
  .endsWith("/api/v1")
  ? rawApiBaseUrl.replace(/\/+$/, "")
  : `${rawApiBaseUrl.replace(/\/+$/, "")}/api/v1`;

'@

if (-not [regex]::IsMatch($content, $pattern)) {
    Write-Host "ERROR: Could not find 'export const API_BASE_URL = ...' in src\lib\api.ts." -ForegroundColor Red
    Write-Host "No changes were made. Backup: $backup" -ForegroundColor Yellow
    exit 1
}

$content = [regex]::Replace($content, $pattern, $replacement, 1)
Set-Content -Path $apiFile -Value $content -Encoding UTF8

Write-Host "Patched src\lib\api.ts successfully." -ForegroundColor Green
Write-Host "Backup created at: $backup" -ForegroundColor DarkGray

if (Test-Path ".\.next") {
    Remove-Item -Recurse -Force ".\.next"
    Write-Host "Deleted .next cache." -ForegroundColor Green
}

Write-Host ""
Write-Host "Now stop every old Next.js terminal, then run:" -ForegroundColor Cyan
Write-Host "pnpm dev"
