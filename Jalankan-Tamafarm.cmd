@echo off
cd /d "%~dp0"
set "DOCKER_EXE=C:\Program Files\Docker\Docker\resources\bin\docker.exe"
"%DOCKER_EXE%" compose up -d --wait --wait-timeout 120
if errorlevel 1 (
  echo Pastikan Docker Desktop sudah berjalan.
  pause
  exit /b 1
)
start "" "http://localhost:8088"
