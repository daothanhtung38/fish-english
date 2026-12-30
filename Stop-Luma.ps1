$ErrorActionPreference = 'Stop'
$state = Join-Path $PSScriptRoot '.run/processes.json'
if (-not (Test-Path -LiteralPath $state)) { Write-Host 'Không có phiên được Start-Luma.ps1 ghi nhận.'; exit }
$processes = Get-Content -LiteralPath $state -Raw | ConvertFrom-Json
foreach ($record in $processes) {
    $targetProcess = Get-Process -Id $record.id -ErrorAction SilentlyContinue
    if (-not $targetProcess) { continue }
    $started = $targetProcess.StartTime.ToUniversalTime()
    $expected = ([DateTime]$record.startedAt).ToUniversalTime()
    if ($targetProcess.Path -eq $record.executable -and [Math]::Abs(($started - $expected).TotalMilliseconds) -lt 1000) {
        $targetProcess.Kill()
        $targetProcess.WaitForExit(10000) | Out-Null
    } else { throw "Tiến trình $($record.id) không khớp phiên đã tạo. Giữ nguyên để tránh dừng nhầm ứng dụng." }
}
Remove-Item -LiteralPath $state
Write-Host 'Đã dừng phiên Luma được ghi nhận.'
