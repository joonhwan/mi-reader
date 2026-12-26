#requires -Version 7.0
# extension/dist 와 스킬을 release/mi-reader-<버전>.zip 으로 묶는다.
$ErrorActionPreference = 'Stop'
$root = Split-Path $PSScriptRoot
$dirty = git -C $root status --porcelain
if ($LASTEXITCODE -ne 0) { exit 1 }
if ($dirty) {
  Write-Host '커밋하지 않은 변경이 있습니다. zip 이 커밋과 같도록 extension/dist 까지 먼저 커밋하세요.'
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
Compress-Archive -Path $stage -DestinationPath $zip -Force
Remove-Item -Recurse -Force $stage
Write-Host "만들었습니다: $zip"
