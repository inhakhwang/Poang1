# ============================================================
#  바탕화면에 "세금계산서 발행" 아이콘을 만든다.
#  (다른 컴퓨터로 옮겼을 때 이 파일을 한 번만 실행하면 아이콘이 생긴다)
# ============================================================

$root      = Split-Path -Parent $PSScriptRoot
$launch    = Join-Path $root "scripts\launch.ps1"
$icon      = Join-Path $root "app.ico"
$desktop   = [Environment]::GetFolderPath("Desktop")
$lnkPath   = Join-Path $desktop "세금계산서 발행.lnk"
$powershell = Join-Path $env:SystemRoot "System32\WindowsPowerShell\v1.0\powershell.exe"

$shell = New-Object -ComObject WScript.Shell
$sc = $shell.CreateShortcut($lnkPath)
$sc.TargetPath       = $powershell
$sc.Arguments        = "-WindowStyle Hidden -ExecutionPolicy Bypass -File `"$launch`""
$sc.WorkingDirectory = $root
$sc.WindowStyle      = 7   # 최소화로 시작(명령창 안 보이게)
$sc.Description       = "세금계산서 발행 프로그램"
if (Test-Path $icon) { $sc.IconLocation = $icon }
$sc.Save()

Write-Host "바탕화면에 '세금계산서 발행' 아이콘을 만들었습니다: $lnkPath"
