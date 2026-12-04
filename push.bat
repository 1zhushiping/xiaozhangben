@echo off
setlocal
cd /d "%~dp0"

echo.
echo ================================================
echo  Push XiaoZhangBen to GitHub Pages
echo ================================================
echo.

if "%~1"=="" goto :usage

set "GHUSER=%~1"
set "REPO=xiaozhangben"

echo User: %GHUSER%
echo Repo: %REPO%
echo.

git remote remove origin >nul 2>nul
git remote add origin "https://github.com/%GHUSER%/%REPO%.git"
if errorlevel 1 goto :fail_remote

echo Remote added. Pushing...
echo.
echo If a browser opens asking you to log in, approve it.
echo If it asks for a password, use a Personal Access Token
echo (github.com/settings/tokens, check the "repo" scope).
echo.

git push -u origin main
if errorlevel 1 goto :fail_push

echo.
echo ================================================
echo  SUCCESS
echo ================================================
echo.
echo Next: enable Pages at
echo   https://github.com/%GHUSER%/%REPO%/settings/pages
echo   Source: Deploy from a branch
echo   Branch: main, folder: /docs
echo.
echo Your site: https://%GHUSER%.github.io/%REPO%/
echo.
goto :end

:usage
echo Usage: push.bat YOUR_GITHUB_USERNAME
echo.
echo Example:
echo   push.bat balloon
echo.
echo Or run these two commands manually:
echo   git remote add origin https://github.com/YOURNAME/xiaozhangben.git
echo   git push -u origin main
goto :end

:fail_remote
echo.
echo [ERROR] git remote add failed. Check the username.
goto :end

:fail_push
echo.
echo [ERROR] push failed. Common causes:
echo   1. Repository does not exist - create it at github.com/new
echo      Name it xiaozhangben, choose Public, do NOT add a README.
echo   2. Wrong username.
echo   3. Bad credentials - use a Personal Access Token with "repo" scope.
goto :end

:end
echo.
echo Press any key to close.
pause >nul