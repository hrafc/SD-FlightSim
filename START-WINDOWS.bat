@echo off
cd /d "%~dp0"
where py >nul 2>nul
if %errorlevel% equ 0 (
  start "SKY DOMINANCE server" cmd /k "py -m http.server 8000"
) else (
  where python >nul 2>nul
  if errorlevel 1 (
    echo Python 3 is required for this launcher. See README.md for alternatives.
    pause
    exit /b 1
  )
  start "SKY DOMINANCE server" cmd /k "python -m http.server 8000"
)
timeout /t 2 /nobreak >nul
start "" "http://localhost:8000/"
