@echo off
title Eldermonk Interactive - website
cd /d "%~dp0"

where node >nul 2>nul
if errorlevel 1 (
  echo Node.js is not installed. Get it from https://nodejs.org and run this again.
  pause
  exit /b 1
)

if not exist node_modules (
  echo First run: installing packages...
  call npm install
  if errorlevel 1 (
    echo npm install failed.
    pause
    exit /b 1
  )
)

echo Starting the site. It will open in your browser.
echo Close this window, or press Ctrl+C, to stop it.
echo.
call npm run dev -- --open

pause
