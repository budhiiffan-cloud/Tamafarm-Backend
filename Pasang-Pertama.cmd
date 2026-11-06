@echo off
cd /d "%~dp0"
echo ==========================================================
echo   Menjalankan Pemasangan Pertama Tamafarm...
echo ==========================================================
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0Pasang-Pertama.ps1"
echo.
pause
