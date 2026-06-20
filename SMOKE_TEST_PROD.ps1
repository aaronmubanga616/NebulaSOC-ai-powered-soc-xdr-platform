$ErrorActionPreference = "Continue"
$Gateway = "http://localhost:8081"
$Targets = @(
  @{ Name = "root"; Url = "$Gateway/" },
  @{ Name = "login"; Url = "$Gateway/login" },
  @{ Name = "docs"; Url = "$Gateway/docs" },
  @{ Name = "health"; Url = "$Gateway/health" },
  @{ Name = "ops-status"; Url = "$Gateway/api/v1/ops/status" },
  @{ Name = "storage-health"; Url = "$Gateway/api/v1/storage/health" },
  @{ Name = "realtime-health"; Url = "$Gateway/api/v1/realtime/health" },
  @{ Name = "investigation-health"; Url = "$Gateway/api/v1/investigation/health" }
)
Write-Host "NebulaSOC production smoke test" -ForegroundColor Cyan
$failed = 0
foreach ($target in $Targets) {
  try {
    $response = Invoke-WebRequest $target.Url -UseBasicParsing -TimeoutSec 12
    if ($response.StatusCode -ge 200 -and $response.StatusCode -lt 500) { Write-Host "OK   $($target.Name) $($response.StatusCode) $($target.Url)" -ForegroundColor Green } else { Write-Host "FAIL $($target.Name) $($response.StatusCode) $($target.Url)" -ForegroundColor Red; $failed += 1 }
  } catch { Write-Host "FAIL $($target.Name) $($target.Url) - $($_.Exception.Message)" -ForegroundColor Red; $failed += 1 }
}
if ($failed -eq 0) { Write-Host "Smoke test passed." -ForegroundColor Green; exit 0 }
Write-Host "Smoke test failed with $failed failed target(s)." -ForegroundColor Red
exit 1
