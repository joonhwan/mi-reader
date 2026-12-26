# Packs extension/dist and the skill into release/mi-reader-<version>.zip. ASCII only: Windows PowerShell 5.1 misreads UTF-8 without BOM.
$ErrorActionPreference = 'Stop'
$root = Split-Path $PSScriptRoot
$dirty = git -C $root status --porcelain
if ($LASTEXITCODE -ne 0) { exit 1 }
if ($dirty) {
  Write-Host 'Uncommitted changes. Commit them first (including extension/dist), so that the zip matches a commit:'
  $dirty | ForEach-Object { Write-Host "  $_" }
  exit 1
}
$version = (Get-Content -Raw (Join-Path $root 'extension/dist/manifest.json') | ConvertFrom-Json).version
$out = Join-Path $root 'release'
$stage = Join-Path $out 'mi-reader'
if (Test-Path $stage) { Remove-Item -Recurse -Force $stage }
New-Item -ItemType Directory -Force (Join-Path $stage 'skill') | Out-Null
Copy-Item -Recurse (Join-Path $root 'extension/dist') (Join-Path $stage 'extension')
Copy-Item (Join-Path $root 'skill/mi-reader/SKILL.md'), (Join-Path $root 'skill/mi-reader/open.ps1') (Join-Path $stage 'skill')
Copy-Item (Join-Path $PSScriptRoot 'INSTALL.txt') $stage
$zip = Join-Path $out "mi-reader-$version.zip"
if (Test-Path $zip) { Remove-Item -Force $zip }
# Not Compress-Archive: 5.1 started from PowerShell 7 picks up 7's Archive module and breaks.
# Entries are added one by one because 5.1's CreateFromDirectory writes backslashes into the zip.
Add-Type -AssemblyName System.IO.Compression, System.IO.Compression.FileSystem
$archive = [IO.Compression.ZipFile]::Open($zip, 'Create')
try {
  Get-ChildItem -Recurse -File $stage | ForEach-Object {
    $name = $_.FullName.Substring($out.Length + 1).Replace('\', '/')
    [IO.Compression.ZipFileExtensions]::CreateEntryFromFile($archive, $_.FullName, $name) | Out-Null
  }
} finally {
  $archive.Dispose()
}
Remove-Item -Recurse -Force $stage
Write-Host "Created $zip"
