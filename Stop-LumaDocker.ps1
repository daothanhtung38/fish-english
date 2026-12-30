$ErrorActionPreference = 'Stop'
Set-Location -LiteralPath $PSScriptRoot
$dockerCommand = Get-Command docker -ErrorAction SilentlyContinue
$docker = if ($dockerCommand) { $dockerCommand.Source } else { $null }
if (-not $docker) {
    $docker = @(
        (Join-Path $env:LOCALAPPDATA 'Programs\DockerDesktop\resources\bin\docker.exe'),
        (Join-Path $env:ProgramFiles 'Docker\Docker\resources\bin\docker.exe')
    ) | Where-Object { Test-Path -LiteralPath $_ } | Select-Object -First 1
}
if (-not $docker) { throw 'Khong tim thay Docker CLI.' }
& $docker compose stop
if ($LASTEXITCODE -ne 0) { throw 'Khong dung duoc Docker Compose.' }
Write-Host 'Da dung Luma. Du lieu PostgreSQL van duoc giu trong Docker volume.'
