@echo off
setlocal
cd /d "%~dp0"
title Sync to phone

where node >nul 2>nul
if errorlevel 1 (
  echo.
  echo [ERROR] Node.js not found.
  echo Install from https://nodejs.org
  echo.
  pause
  exit /b 1
)

node sync.js %*
echo.
pause
