param(
    [ValidateSet('Start','Status','Stop','Backup','Drill')] [string]$Action='Status',
    [string]$Snapshot,
    [switch]$Build
)
$ErrorActionPreference='Stop'
Set-StrictMode -Version Latest
$root=Split-Path -Parent $PSScriptRoot
Set-Location -LiteralPath $root
$stage=Join-Path $root '.run/staging'
$docker=Get-Command docker.exe -ErrorAction SilentlyContinue | Select-Object -ExpandProperty Source
if (!$docker) { $docker=Join-Path $env:LOCALAPPDATA 'Programs/DockerDesktop/resources/bin/docker.exe' }
function Invoke-DockerTool {
    & $docker @args
    if ($LASTEXITCODE -ne 0) {throw "Docker failed, exit code $LASTEXITCODE"}
}
function Invoke-PilotCompose {
    Invoke-DockerTool compose --env-file .run/staging/pilot.env -f compose.staging.yaml -p luma-staging @args
}
function Initialize-PilotFolders([string]$Base) {
    foreach ($name in 'mail','alerts','media') {
        New-Item -Force -ItemType Directory -Path (Join-Path $Base $name) | Out-Null
    }
}
function Get-PilotCounts {
    Invoke-PilotCompose exec -T db psql -X -U pilot -d pilot -At -c 'SELECT (SELECT COUNT(*) FROM learner),(SELECT COUNT(*) FROM catalog_lesson),(SELECT COUNT(*) FROM study_session),(SELECT COUNT(*) FROM saved_item),(SELECT COUNT(*) FROM review_event),(SELECT COUNT(*) FROM pilot_feedback)'
}
$env:PILOT_PORT='5443'
$env:PILOT_ROOT='.run/staging'
if ($Action -eq 'Start') {
    Initialize-PilotFolders $stage
    if (!(Test-Path -LiteralPath "$stage/pilot.env")) {
        $secret=[guid]::NewGuid().ToString('N')+[guid]::NewGuid().ToString('N')
        Set-Content -LiteralPath "$stage/pilot.env" -Value "PILOT_DB_PASSWORD=$secret" -Encoding ascii
    }
    New-Item -ItemType Directory -Force -Path "$stage/tls" | Out-Null
    if (!(Test-Path -LiteralPath "$stage/tls/localhost.crt")) {
        $ssl=Get-Command openssl.exe -ErrorAction SilentlyContinue | Select-Object -ExpandProperty Source
        if (!$ssl) { $ssl=Join-Path $env:ProgramFiles 'Git/usr/bin/openssl.exe' }
        & $ssl req -x509 -newkey rsa:3072 -nodes -days 90 -subj '/CN=localhost' -addext 'subjectAltName=DNS:localhost,IP:127.0.0.1' -keyout "$stage/tls/localhost.key" -out "$stage/tls/localhost.crt"
        if ($LASTEXITCODE -ne 0) { throw 'TLS generation failed' }
    }
    foreach($media in Get-ChildItem -File -LiteralPath 'backend/src/main/resources/static/media') {
        if (!(Test-Path -LiteralPath "$stage/media/$($media.Name)")) {Copy-Item -LiteralPath $media.FullName -Destination "$stage/media"}
    }
    if ($Build) {Invoke-DockerTool compose build api web}
    Invoke-PilotCompose up -d --wait
    Invoke-PilotCompose ps
    return
}
if($Action -eq 'Stop'){ Invoke-PilotCompose stop;return }
if($Action -eq 'Status'){ Invoke-PilotCompose ps;return }
if($Action -eq 'Backup'){
    $Snapshot=Get-Date -Format 'yyyyMMdd-HHmmss-fff'
    $dest=Join-Path $root ".run/snapshots/$Snapshot"
    New-Item -ItemType Directory -Path "$dest/media" | Out-Null
    # The pilot mounts this media directory read-only. Do not restore login cookies or recovery codes.
    Invoke-PilotCompose exec -T db pg_dump -U pilot -d pilot -Fc --exclude-table-data=spring_session --exclude-table-data=spring_session_attributes --exclude-table-data=account_challenge -f "/tmp/$Snapshot.dump"
    Invoke-PilotCompose cp "db:/tmp/$Snapshot.dump" "$dest/db.dump"
    Invoke-PilotCompose exec -T db unlink "/tmp/$Snapshot.dump"
    foreach($file in Get-ChildItem -LiteralPath "$stage/media" -File){ Copy-Item -LiteralPath $file.FullName -Destination "$dest/media" }
    $checks=@(Get-ChildItem -File -LiteralPath "$dest/media" | ForEach-Object {
        [pscustomobject]@{name=$_.Name;hash=(Get-FileHash -LiteralPath $_.FullName).Hash}
    })
    if (!$checks.Count) { throw 'No media in snapshot' }
    $manifest=@{media=$checks;db=(Get-FileHash -LiteralPath "$dest/db.dump").Hash;counts=(Get-PilotCounts)}
    $manifest|ConvertTo-Json -Depth 5 | Set-Content -LiteralPath "$dest/manifest.json" -Encoding utf8
    Write-Output $Snapshot
    return
}
if ($Snapshot -notmatch '^\d{8}-\d{6}-\d{3}$'){throw 'Supply the ID returned by Backup'}
$source=Join-Path $root ".run/snapshots/$Snapshot"
$manifest=Get-Content -LiteralPath "$source/manifest.json" -Raw -Encoding utf8|ConvertFrom-Json
if((Get-FileHash -LiteralPath "$source/db.dump").Hash -ne $manifest.db){throw 'Invalid database checksum'}
$drill='luma-drill-'+[guid]::NewGuid().ToString('N').Substring(0,12)
$env:PILOT_ROOT=".run/$drill"
$env:PILOT_PORT='5444'
$dir=Join-Path $root $env:PILOT_ROOT
Initialize-PilotFolders $dir
foreach($media in $manifest.media) {
    if($media.name -notmatch '^[A-Za-z0-9][A-Za-z0-9_.-]+$'){ throw 'Invalid media file name' }
    Copy-Item -LiteralPath "$source/media/$($media.name)" -Destination "$dir/media"
    if((Get-FileHash -LiteralPath "$dir/media/$($media.name)").Hash -ne $media.hash){throw 'Invalid restored media'}
}
function Invoke-DrillCompose {
    Invoke-DockerTool compose --env-file .run/staging/pilot.env -f compose.staging.yaml -p $drill @args
}
try {
    Invoke-DrillCompose up -d --wait db
    Invoke-DrillCompose cp "$source/db.dump" db:/tmp/restore.dump
    Invoke-DrillCompose exec -T db pg_restore -U pilot -d pilot --exit-on-error --no-owner --single-transaction /tmp/restore.dump
    $query='SELECT (SELECT COUNT(*) FROM learner),(SELECT COUNT(*) FROM catalog_lesson),(SELECT COUNT(*) FROM study_session),(SELECT COUNT(*) FROM saved_item),(SELECT COUNT(*) FROM review_event),(SELECT COUNT(*) FROM pilot_feedback)'
    $counts=Invoke-DrillCompose exec -T db psql -X -U pilot -d pilot -At -c $query
    if ($counts -ne $manifest.counts) { throw 'Restored row counts differ' }
    Invoke-DrillCompose up -d --wait api web
    $verify=Join-Path $PSScriptRoot 'verify-pilot.mjs'
    node $verify
    if($LASTEXITCODE -ne 0){throw 'Restored site check failed'}
    "PASS $Snapshot | $counts | $($manifest.media.Count) media files"
} finally {
    # Only the new isolated drill project has a disposable database.
    if ($drill -match '^luma-drill-[a-f0-9]{12}$') {Invoke-DrillCompose down -v}
}
