# Run with both pwsh and powershell (5.1). ASCII only: 5.1 misreads UTF-8 without BOM.
$ErrorActionPreference = 'Stop'
$open = Join-Path $PSScriptRoot 'open.ps1'
$shell = (Get-Process -Id $PID).Path
$korean = -join [char[]](0xC124, 0xACC4, 0x20, 0xBB38, 0xC11C)
$root = Join-Path ([IO.Path]::GetTempPath()) ('mi-open-' + [guid]::NewGuid())
$dir = Join-Path $root $korean
New-Item -ItemType Directory -Path $dir | Out-Null
$file = Join-Path $dir "it's b#1.md"
Set-Content -LiteralPath $file -Value '# a'
$tail = '/%EC%84%A4%EA%B3%84%20%EB%AC%B8%EC%84%9C/it%27s%20b%231.md'
$failed = 0
function Check($name, $ok, $got) {
  if ($ok) { "ok   $name" } else { $script:failed++; "FAIL $name : $got" }
}
try {
  $url = & $open -Path $file -PrintOnly
  Check 'no line' ($url.StartsWith('file:///') -and $url.EndsWith($tail)) $url
  $url = & $open -Path $file -Line 42 -PrintOnly
  Check 'line' $url.EndsWith("$tail#L42") $url
  $url = & $open -Path $file -Line 42 -EndLine 45 -PrintOnly
  Check 'line range' $url.EndsWith("$tail#L42-L45") $url
  Push-Location $dir
  $url = & $open -Path "it's b#1.md" -PrintOnly
  Pop-Location
  Check 'relative path' $url.EndsWith($tail) $url
  $ErrorActionPreference = 'Continue' # 5.1 turns native stderr into an error
  & $shell -NoProfile -ExecutionPolicy Bypass -File $open -Path (Join-Path $dir 'none.md') -PrintOnly 2>&1 | Out-Null
  Check 'missing file exits 1' ($LASTEXITCODE -eq 1) $LASTEXITCODE
} finally {
  Remove-Item -LiteralPath $root -Recurse -Force
}
exit $failed
