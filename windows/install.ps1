# DearSoft-Gate (Windows PowerShell Installer)
$ErrorActionPreference = "Stop"
$Root = Split-Path -Parent (Split-Path -Parent $MyCommand.Path)
$InstallDir = Join-Path $env:LOCALAPPDATA "DearSoftGate"
$ConfigDir = Join-Path $env:USERPROFILE ".config\dearsoft-gate"

New-Item -ItemType Directory -Force -Path $InstallDir, $ConfigDir | Out-Null
Copy-Item -Recurse -Force (Join-Path $Root "dearsoft_gate") $InstallDir

$Py = (Get-Command python -ErrorAction SilentlyContinue).Source
if (-not $Py) { $Py = (Get-Command py -ErrorAction SilentlyContinue).Source }
if (-not $Py) { Write-Warning "Python 3 not found in PATH."; exit 1 }

$env:PYTHONPATH = $InstallDir
& $Py -m dearsoft_gate.cli setup

$GatewayPath = Join-Path $InstallDir "dearsoft_gate\gateway.py"
$StartupDir = [Environment]::GetFolderPath("Startup")
Set-Content -Path (Join-Path $StartupDir "DearSoftGate.bat") -Value "@echo off`r`nstart `"`" /min `"$Py`" `"$GatewayPath`"`r`n" -Encoding ASCII

$DesktopDir = [Environment]::GetFolderPath("Desktop")
Set-Content -Path (Join-Path $DesktopDir "DearSoft-Gate.bat") -Value "@echo off`r`nset PYTHONPATH=$InstallDir`r`n`"$Py`" -m dearsoft_gate.cli app`r`n" -Encoding ASCII

Write-Host "DearSoft-Gate installed! Control UI: http://127.0.0.1:8088/ui"
