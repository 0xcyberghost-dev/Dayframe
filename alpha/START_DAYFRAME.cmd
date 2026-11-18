@echo off
setlocal
cd /d "%~dp0"
echo.
echo Dayframe V2 - Internal Alpha 01
echo Running on your own computer only: http://127.0.0.1:8769
echo Keep this window open while testing. Press Ctrl+C to stop.
echo.
where py >nul 2>nul
if not errorlevel 1 goto use_py
where python >nul 2>nul
if not errorlevel 1 goto use_python
echo Python was not found. Run this from a terminal with Python installed.
pause
goto end
:use_py
py -m http.server 8769 --bind 127.0.0.1 --directory dist
goto end
:use_python
python -m http.server 8769 --bind 127.0.0.1 --directory dist
:end
endlocal
