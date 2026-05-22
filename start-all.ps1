$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$logs = Join-Path $root "logs"
$pidFile = Join-Path $root ".pids"
New-Item -ItemType Directory -Force -Path $logs | Out-Null
if (Test-Path $pidFile) { Remove-Item -LiteralPath $pidFile -Force }

function Start-App {
    param(
        [string]$Name,
        [string]$Workdir,
        [string]$Command
    )
    $out = Join-Path $logs "$Name.log"
    $err = Join-Path $logs "$Name.err.log"
    $process = Start-Process -FilePath "powershell" `
        -ArgumentList "-NoProfile", "-ExecutionPolicy", "Bypass", "-Command", $Command `
        -WorkingDirectory $Workdir `
        -RedirectStandardOutput $out `
        -RedirectStandardError $err `
        -WindowStyle Hidden `
        -PassThru
    "$Name=$($process.Id)" | Add-Content -Path $pidFile
    Write-Host "$Name iniciado em PID $($process.Id)"
}

Start-App -Name "backend" -Workdir (Join-Path $root "backend") -Command "npm run dev"
Start-Sleep -Seconds 2
Start-App -Name "frontend" -Workdir (Join-Path $root "frontend") -Command "npm run dev -- --port 5173"

Write-Host "Frontend: http://127.0.0.1:5173"
Write-Host "Backend: http://localhost:4000"
