@echo off
chcp 65001 >nul
rem 바탕화면에 "세금계산서 발행" 아이콘을 만듭니다. (처음 한 번만, 또는 새 컴퓨터에서)
powershell -ExecutionPolicy Bypass -File "%~dp0scripts\make-icon.ps1"
powershell -ExecutionPolicy Bypass -File "%~dp0scripts\create-shortcut.ps1"
echo.
echo ============================================
echo  바탕화면에 "세금계산서 발행" 아이콘을 만들었습니다.
echo  이제 그 아이콘을 더블클릭해서 사용하세요.
echo ============================================
echo.
pause
