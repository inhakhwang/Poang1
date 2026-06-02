@echo off
rem 세금계산서 발행 프로그램 실행 (더블클릭용 예비 실행 파일)
rem 보통은 바탕화면의 "세금계산서 발행" 아이콘을 쓰세요. 이 파일도 더블클릭하면 동일하게 동작합니다.
powershell -WindowStyle Hidden -ExecutionPolicy Bypass -File "%~dp0scripts\launch.ps1"
exit
