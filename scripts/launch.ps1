# ============================================================
#  세금계산서 발행 - 실행기 (launch.ps1)
#  바탕화면 아이콘이 이 파일을 (보이지 않게) 실행합니다.
#  하는 일: ① 서버가 꺼져 있으면 조용히 켜고 ② 다 켜지면 앱 창을 자동으로 엽니다.
#  사용자는 검은 명령창을 볼 필요가 전혀 없습니다.
# ============================================================

$ErrorActionPreference = "SilentlyContinue"

# 프로젝트 폴더 (이 스크립트의 상위 폴더)
$root = Split-Path -Parent $PSScriptRoot
Set-Location $root

# 포트 번호는 config\port.txt 한 곳에서만 관리합니다 (get-port.ps1 이 읽어 줌)
$port = & (Join-Path $PSScriptRoot "get-port.ps1")
$url  = "http://localhost:$port"

# 서버가 떠 있는지 빠르게 확인
function Test-ServerUp {
    try {
        $client = New-Object System.Net.Sockets.TcpClient
        $client.Connect("127.0.0.1", $port)
        $client.Close()
        return $true
    } catch {
        return $false
    }
}

if (-not (Test-ServerUp)) {
    # 최초 1회: 필요한 준비물이 없으면 자동 설치/빌드 (시간이 좀 걸릴 수 있음)
    if (-not (Test-Path "$root\node_modules")) {
        Start-Process -FilePath "cmd.exe" -ArgumentList "/c npm install" -WorkingDirectory $root -WindowStyle Hidden -Wait
    }
    if (-not (Test-Path "$root\.next\BUILD_ID")) {
        Start-Process -FilePath "cmd.exe" -ArgumentList "/c npm run build" -WorkingDirectory $root -WindowStyle Hidden -Wait
    }

    # 서버를 보이지 않게(숨김) 백그라운드로 켠다 (PORT 환경변수로 포트 전달 → Next.js 가 그대로 사용)
    Start-Process -FilePath "cmd.exe" -ArgumentList "/c set `"PORT=$port`" && npm run start" -WorkingDirectory $root -WindowStyle Hidden

    # 서버가 응답할 때까지 최대 90초 대기
    for ($i = 0; $i -lt 90; $i++) {
        if (Test-ServerUp) { break }
        Start-Sleep -Seconds 1
    }
    Start-Sleep -Seconds 1
}

# ── 앱처럼 깔끔한 창으로 열기 (주소창 없는 '앱 모드') ──
# 우선순위: 마이크로소프트 엣지 → 크롬 → 기본 브라우저
$edgePaths = @(
    "${env:ProgramFiles(x86)}\Microsoft\Edge\Application\msedge.exe",
    "${env:ProgramFiles}\Microsoft\Edge\Application\msedge.exe"
)
$chromePaths = @(
    "${env:ProgramFiles}\Google\Chrome\Application\chrome.exe",
    "${env:ProgramFiles(x86)}\Google\Chrome\Application\chrome.exe"
)

$browser = $null
foreach ($p in $edgePaths)   { if (Test-Path $p) { $browser = $p; break } }
if (-not $browser) { foreach ($p in $chromePaths) { if (Test-Path $p) { $browser = $p; break } } }

if ($browser) {
    # --app 모드: 주소창/탭 없는 단독 앱 창 (노인용으로 가장 단순)
    Start-Process -FilePath $browser -ArgumentList "--app=$url --window-size=1100,900"
} else {
    # 엣지/크롬이 없으면 기본 브라우저로 열기
    Start-Process $url
}
