@echo off
setlocal
cd /d "%~dp0"
echo.
echo Dayframe V2 - Internal Alpha 01
echo Running on your own computer only: http://127.0.0.1:8769
echo Keep this window open while testing. Press Ctrl+C to stop.
echo.
where py >nul 2>nul
if %ERRORLEVEL%==0 (
  py -m http.server 8769 --bind 127.0.0.1 --directory dist
) else (
  where python >nul 2>nul
  if %ERRORLEVEL%==0 (
    python -m http.server 8769 --bind 127.0.0.1 --directory dist
  ) else (
    echo Python was not found. Install Python or use your existing VS Code Python terminal.
    pause
  )
)
endlocal
