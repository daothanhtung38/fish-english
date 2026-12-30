param([switch]$NoBuild)
$ErrorActionPreference = 'Stop'
Set-Location -LiteralPath $PSScriptRoot

$dockerCommand = Get-Command docker -ErrorAction SilentlyContinue
$docker = if ($dockerCommand) { $dockerCommand.Source } else { $null }
if (-not $docker) {
    foreach ($candidate in @(
        (Join-Path $env:LOCALAPPDATA 'Programs\DockerDesktop\resources\bin\docker.exe'),
        (Join-Path $env:ProgramFiles 'Docker\Docker\resources\bin\docker.exe')
    )) {
        if (Test-Path -LiteralPath $candidate) { $docker = $candidate; break }
    }
}
if (-not $docker) { throw 'Docker Desktop chua duoc cai dat.' }

& $docker info --format '{{.ServerVersion}}' *> $null
if ($LASTEXITCODE -ne 0) {
    $desktop = @(
        (Join-Path $env:LOCALAPPDATA 'Programs\DockerDesktop\Docker Desktop.exe'),
        (Join-Path $env:ProgramFiles 'Docker\Docker\Docker Desktop.exe')
    ) | Where-Object { Test-Path -LiteralPath $_ } | Select-Object -First 1
    if (-not $desktop) { throw 'Khong tim thay Docker Desktop de khoi dong.' }
    Start-Process -FilePath $desktop -WindowStyle Hidden
    Write-Host 'Dang doi Docker Desktop khoi dong...'
    for ($attempt = 0; $attempt -lt 30; $attempt++) {
        Start-Sleep -Seconds 3
        & $docker info --format '{{.ServerVersion}}' *> $null
        if ($LASTEXITCODE -eq 0) { break }
    }
    if ($LASTEXITCODE -ne 0) { throw 'Docker chua san sang. Xem trang thai Docker Desktop roi thu lai.' }
}

if (-not (Test-Path -LiteralPath '.env')) {
    $databasePassword = [guid]::NewGuid().ToString('N') + [guid]::NewGuid().ToString('N')
    @(
        'POSTGRES_DB=luma',
        'POSTGRES_USER=luma',
        "POSTGRES_PASSWORD=$databasePassword",
        'LUMA_DEMO_PASSWORD=LumaDemo!2026'
    ) | Set-Content -LiteralPath '.env' -Encoding ascii
    Write-Host 'Da tao .env voi mat khau database rieng.'
}

$composeArguments = @('compose', 'up', '--detach', '--wait', '--wait-timeout', '180')
if (-not $NoBuild) { $composeArguments += '--build' }
& $docker @composeArguments
if ($LASTEXITCODE -ne 0) { throw 'Chay Docker chua thanh cong. Xem docker compose ps va docker compose logs.' }
Write-Host ''
Write-Host 'Website: http://127.0.0.1:5173'
Write-Host 'Docker Desktop > Containers > luma'
Write-Host 'Tai khoan local: demo@luma.local / LumaDemo!2026 (hoac mat khau LUMA_DEMO_PASSWORD trong .env)'
Write-Host 'Dung website: .\Stop-LumaDocker.ps1'
