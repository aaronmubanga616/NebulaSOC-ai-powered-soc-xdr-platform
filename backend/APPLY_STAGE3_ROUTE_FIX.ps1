$ErrorActionPreference = "Stop"

Write-Host "NebulaSOC Stage 3 router registration fix" -ForegroundColor Cyan

if (-not (Test-Path ".\app\main.py")) {
    Write-Host "ERROR: app\main.py was not found." -ForegroundColor Red
    Write-Host "Run this script from the backend folder." -ForegroundColor Yellow
    exit 1
}

if (-not (Test-Path ".\app\api\detections.py")) {
    Write-Host "ERROR: app\api\detections.py was not found." -ForegroundColor Red
    exit 1
}

$mainPath = Resolve-Path ".\app\main.py"
$backupPath = "$mainPath.stage3.bak"

Copy-Item $mainPath $backupPath -Force
Write-Host "Backup created: $backupPath" -ForegroundColor DarkGray

$content = Get-Content $mainPath -Raw

$importLine = "from app.api.detections import router as detections_router"

if ($content -notmatch [regex]::Escape($importLine)) {
    $fastApiImportPattern = "(?m)^(from fastapi[^\r\n]*\r?\n)"
    if ($content -match $fastApiImportPattern) {
        $content = [regex]::Replace(
            $content,
            $fastApiImportPattern,
            "`$1$importLine`r`n",
            1
        )
    } else {
        $content = "$importLine`r`n$content"
    }

    Write-Host "Added detection router import." -ForegroundColor Green
} else {
    Write-Host "Detection router import already exists." -ForegroundColor Yellow
}

$routerBlock = @'
app.include_router(
    detections_router,
    prefix="/api/v1/detections",
    tags=["detections"],
)
'@

if ($content -notmatch 'prefix\s*=\s*["'']\/api\/v1\/detections["'']') {
    $healthPattern = "(?m)^@app\.(get|post|put|delete|patch)\("
    $match = [regex]::Match($content, $healthPattern)

    if ($match.Success) {
        $content = $content.Insert(
            $match.Index,
            "$routerBlock`r`n`r`n"
        )
    } else {
        $content = "$content`r`n`r`n$routerBlock`r`n"
    }

    Write-Host "Added detection router registration." -ForegroundColor Green
} else {
    Write-Host "Detection router registration already exists." -ForegroundColor Yellow
}

Set-Content -Path $mainPath -Value $content -Encoding UTF8

$python = $null

if (Test-Path ".\.venv\Scripts\python.exe") {
    $python = (Resolve-Path ".\.venv\Scripts\python.exe").Path
} elseif (Get-Command python -ErrorAction SilentlyContinue) {
    $python = "python"
} elseif (Get-Command py -ErrorAction SilentlyContinue) {
    $python = "py"
}

if (-not $python) {
    Write-Host "main.py was patched, but Python was not found for verification." -ForegroundColor Yellow
    exit 0
}

Write-Host ""
Write-Host "Verifying registered routes..." -ForegroundColor Cyan

& $python -c "import app.main as m; paths=[r.path for r in m.app.routes]; print(*paths, sep='\n'); required={'/api/v1/detections/rules','/api/v1/detections/sample-events','/api/v1/detections/evaluate'}; missing=required-set(paths); raise SystemExit(1 if missing else 0)"

if ($LASTEXITCODE -ne 0) {
    Write-Host ""
    Write-Host "The file was patched, but verification failed." -ForegroundColor Red
    Write-Host "Restore the backup with:" -ForegroundColor Yellow
    Write-Host "Copy-Item '$backupPath' '$mainPath' -Force"
    exit 1
}

Write-Host ""
Write-Host "DETECTION_ROUTES_OK" -ForegroundColor Green
Write-Host ""
Write-Host "Now restart the backend:" -ForegroundColor Cyan
Write-Host ".\.venv\Scripts\python.exe -m uvicorn app.main:app --reload --host 127.0.0.1 --port 8000"
