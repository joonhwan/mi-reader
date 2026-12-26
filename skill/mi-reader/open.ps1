# Opens a markdown, html or code file in Chrome, optionally at a line (not for html). ASCII only: Windows PowerShell 5.1 misreads UTF-8 without BOM.
param(
  [Parameter(Mandatory)] [string] $Path,
  [int] $Line,
  [int] $EndLine,
  [switch] $PrintOnly
)
$ErrorActionPreference = 'Stop'
if (-not (Test-Path -LiteralPath $Path -PathType Leaf)) {
  [Console]::Error.WriteLine("File not found: $Path")
  exit 1
}
$full = (Get-Item -LiteralPath $Path -Force).FullName
$drive, $rest = $full.Replace('\', '/').Split('/')
$encoded = $rest | ForEach-Object { [uri]::EscapeDataString($_).Replace("'", '%27') }
$url = 'file:///' + ((@($drive) + $encoded) -join '/')
if ($Line -gt 0) {
  $url += "#L$Line"
  if ($EndLine -gt $Line) { $url += "-L$EndLine" }
}
if ($PrintOnly) { $url } else { Start-Process -FilePath 'chrome.exe' -ArgumentList $url }
