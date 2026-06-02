@echo off
chcp 65001 >nul
rem 백그라운드에서 켜져 있는 세금계산서 서버를 끕니다. (보통은 끌 필요 없이 그냥 두셔도 됩니다)
rem 포트 번호는 config\port.txt 한 곳에서만 관리합니다 (get-port.ps1 이 읽어 줌)
for /f "usebackq delims=" %%p in (`powershell -ExecutionPolicy Bypass -File "%~dp0scripts\get-port.ps1"`) do set "PORT=%%p"
powershell -ExecutionPolicy Bypass -Command "Get-NetTCPConnection -LocalPort %PORT% -State Listen -ErrorAction SilentlyContinue | ForEach-Object { Stop-Process -Id $_.OwningProcess -Force -ErrorAction SilentlyContinue }"
echo 세금계산서 프로그램을 종료했습니다. (포트 %PORT%)
timeout /t 2 >nul
exit
