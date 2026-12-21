@echo off
cd /d "%~dp0.."
echo Starting BuildMitr on this computer (demo data). Add --live for real data.
where py >nul 2>nul
if %errorlevel%==0 (py tools\local.py %*) else (python tools\local.py %*)
pause
