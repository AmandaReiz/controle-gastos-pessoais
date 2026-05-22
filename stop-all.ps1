$ErrorActionPreference = "SilentlyContinue"
$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$pidFile = Join-Path $root ".pids"
if (!(Test-Path $pidFile)) {
    Write-Host "Nenhum processo registrado."
    exit 0
}
Get-Content $pidFile | ForEach-Object {
    $parts = $_ -split "="
    Stop-Process -Id ([int]$parts[1]) -Force
    Write-Host "$($parts[0]) parado."
}
Remove-Item -LiteralPath $pidFile -Force
