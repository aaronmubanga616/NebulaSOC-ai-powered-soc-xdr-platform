$ErrorActionPreference = "Stop"

if (-not (Test-Path ".\backend\app\main.py")) {
    Write-Host "Run this script from the AI-SOC-PLATFORM project root." -ForegroundColor Red
    exit 1
}

$mainPath = Resolve-Path ".\backend\app\main.py"
$backupPath = "$mainPath.stage6.bak"
Copy-Item $mainPath $backupPath -Force

$content = Get-Content $mainPath -Raw
$importLine = "from app.api.ai import router as ai_router"

if ($content -notmatch [regex]::Escape($importLine)) {
    $content = "$importLine`r`n$content"
}

$routerBlock = @'
app.include_router(
    ai_router,
    prefix="/api/v1/ai",
    tags=["ai"],
)
'@

if ($content -notmatch 'prefix\s*=\s*["'']\/api\/v1\/ai["'']') {
    $firstRoute = [regex]::Match(
        $content,
        "(?m)^@app\.(get|post|put|delete|patch)\("
    )

    if ($firstRoute.Success) {
        $content = $content.Insert(
            $firstRoute.Index,
            "$routerBlock`r`n`r`n"
        )
    } else {
        $content = "$content`r`n`r`n$routerBlock`r`n"
    }
}

Set-Content -Path $mainPath -Value $content -Encoding UTF8

Write-Host "Stage 6 AI router registered." -ForegroundColor Green
Write-Host "Backup: $backupPath" -ForegroundColor DarkGray
