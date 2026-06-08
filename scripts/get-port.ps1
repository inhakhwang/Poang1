# ============================================================
#  포트 번호 읽기 (단일 출처: config\port.txt)
#  launch.ps1 과 "세금계산서 종료.bat" 이 이 값을 참조합니다.
#  파일이 없거나 숫자를 못 읽으면 기본값 3000 을 사용합니다.
# ============================================================
$root = Split-Path -Parent $PSScriptRoot
$file = Join-Path $root "config\port.txt"
$port = 3000
if (Test-Path $file) {
    $txt = Get-Content $file -Raw
    if ($txt -match '(?m)^\s*(\d{2,5})\s*$') { $port = [int]$matches[1] }
}
$port
