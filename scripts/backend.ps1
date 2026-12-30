param([ValidateSet('run','test','package')][string]$Task = 'run', [switch]$Offline)
$ErrorActionPreference = 'Stop'
$projectRoot = Split-Path -Parent $PSScriptRoot
$portable = Join-Path $projectRoot '.tools/java'
if (Test-Path -LiteralPath $portable) {
    $jdk = Get-ChildItem -LiteralPath $portable -Directory | Where-Object { Test-Path -LiteralPath (Join-Path $_.FullName 'bin/java.exe') } | Select-Object -First 1
    if ($jdk) { $env:JAVA_HOME = $jdk.FullName }
}
if (-not $env:JAVA_HOME) { throw 'Cần JDK 25. Đặt JAVA_HOME rồi chạy lại.' }
$env:MAVEN_USER_HOME = Join-Path $projectRoot '.tools/maven'
$repository = '-Dmaven.repo.local=' + (Join-Path $projectRoot '.tools/repository')
Push-Location (Join-Path $projectRoot 'backend')
try {
    $goal = if ($Task -eq 'run') { 'spring-boot:run' } else { $Task }
    $mavenArguments = @($repository, $goal)
    if ($Offline) { $mavenArguments += '-o' }
    & .\mvnw.cmd @mavenArguments
    if ($LASTEXITCODE -ne 0) { throw "Maven thất bại với mã $LASTEXITCODE" }
} finally { Pop-Location }
