param([switch]$Offline)
$ErrorActionPreference = 'Stop'
$projectRoot = $PSScriptRoot
$runtime = Join-Path $projectRoot '.run'
New-Item -ItemType Directory -Force -Path $runtime | Out-Null
foreach ($port in @(8080,5173)) {
    if (Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue) {
        throw "Cổng $port đang được dùng. Dừng phiên Luma trước đó hoặc ứng dụng dùng cổng này trước khi chạy lại."
    }
}
if (-not (Test-Path -LiteralPath (Join-Path $projectRoot 'web/node_modules'))) {
    Push-Location (Join-Path $projectRoot 'web')
    try { npm ci; if ($LASTEXITCODE -ne 0) { throw 'Không cài được thư viện React.' } } finally { Pop-Location }
}
& (Join-Path $projectRoot 'scripts/backend.ps1') -Task package -Offline:$Offline
$jdk = $env:JAVA_HOME
$jar = Get-ChildItem -LiteralPath (Join-Path $projectRoot 'backend/target') -Filter 'luma-api-*.jar' | Select-Object -First 1
$backend = Start-Process -FilePath (Join-Path $jdk 'bin/java.exe') -ArgumentList @('-jar',('"'+$jar.FullName+'"')) -WorkingDirectory (Join-Path $projectRoot 'backend') -WindowStyle Hidden -PassThru -RedirectStandardOutput (Join-Path $runtime 'backend.log') -RedirectStandardError (Join-Path $runtime 'backend-error.log')
$node = (Get-Command node).Source
$vite = Join-Path $projectRoot 'web/node_modules/vite/bin/vite.js'
$frontend = Start-Process -FilePath $node -ArgumentList @(('"'+$vite+'"'),'--host','127.0.0.1','--port','5173','--strictPort') -WorkingDirectory (Join-Path $projectRoot 'web') -WindowStyle Hidden -PassThru -RedirectStandardOutput (Join-Path $runtime 'frontend.log') -RedirectStandardError (Join-Path $runtime 'frontend-error.log')
@(
    @{id=$backend.Id; executable=(Join-Path $jdk 'bin/java.exe'); startedAt=$backend.StartTime.ToUniversalTime().ToString('o')},
    @{id=$frontend.Id; executable=$node; startedAt=$frontend.StartTime.ToUniversalTime().ToString('o')}
) | ConvertTo-Json | Set-Content -LiteralPath (Join-Path $runtime 'processes.json') -Encoding utf8
$ready = $false
for ($try = 0; $try -lt 40; $try++) {
    try {
        $health = Invoke-RestMethod -Uri 'http://127.0.0.1:8080/actuator/health' -TimeoutSec 2
        if ($health.status -eq 'UP') { $ready = $true; break }
    } catch { Start-Sleep -Seconds 1 }
}
if (-not $ready) { throw 'Backend chưa sẵn sàng. Xem .run/backend.log. Chạy Stop-Luma.ps1 để dừng các tiến trình đã tạo.' }
Write-Host 'Luma đang chạy tại http://127.0.0.1:5173'
Write-Host 'Tài khoản local mặc định: demo@luma.local / LumaDemo!2026'
Write-Host 'Dừng bằng ./Stop-Luma.ps1. Nhật ký nằm trong .run.'
