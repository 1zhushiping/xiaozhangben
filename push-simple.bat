@echo off
chcp 936 >nul
title 推送小账本到 GitHub

rem ============================================================
rem  最简版推送脚本 —— 只需两件事：建好仓库、记住用户名
rem
rem  这个版本比 push-to-github.bat 简单，出错概率更低。
rem  唯一要求：用命令行参数传用户名，不需要交互输入。
rem ============================================================

cd /d "%~dp0"

echo.
echo  ==================================================
echo    推送小账本到 GitHub
echo  ==================================================
echo.

if "%~1"=="" (
  echo  用法：把下面的命令复制到 cmd 窗口里执行，把最后换成你的用户名
  echo.
  echo     push-simple.bat 你的GitHub用户名
  echo.
  echo  例如：
  echo     push-simple.bat balloon
  echo.
  echo  --------------------------------------------------
  echo  或者手动敲这两行（同样效果）：
  echo.
  echo     git remote add origin https://github.com/你的用户名/xiaozhangben.git
  echo     git push -u origin main
  echo  --------------------------------------------------
  echo.
  pause
  exit /b 1
)

set "GHUSER=%~1"
set "REPO=xiaozhangben"

echo  用户名：%GHUSER%
echo  仓库：  %REPO%
echo.

rem 检查是否已有远端
git remote get-url origin >nul 2>nul
if not errorlevel 1 (
  echo  远端已存在，先移除旧的…
  git remote remove origin
)

echo  添加远端…
git remote add origin "https://github.com/%GHUSER%/%REPO%.git"
if errorlevel 1 (
  echo.
  echo  [!] 添加失败，检查用户名是否写对
  pause
  exit /b 1
)

echo.
echo  开始推送。如果弹出浏览器要登录，点授权即可。
echo.
echo  --------------------------------------------------
echo  如果要求输入密码：那不是你的登录密码，
echo  要去 https://github.com/settings/tokens 生成一个
echo  Personal Access Token（勾 repo 权限），粘那个。
echo  --------------------------------------------------
echo.

git push -u origin main
if errorlevel 1 (
  echo.
  echo  ==================================================
  echo   推送失败
  echo  ==================================================
  echo.
  echo  最常见的原因：
  echo.
  echo  1. GitHub 上还没建仓库
  echo     去 https://github.com/new 建一个叫 %REPO% 的 Public 仓库
  echo     不要勾 Add a README file
  echo.
  echo  2. 用户名写错了
  echo     确认网址 https://github.com/你的用户名 能打开
  echo.
  echo  3. 凭据不对
  echo     去 https://github.com/settings/tokens 生成 token（勾 repo）
  echo.
  pause
  exit /b 1
)

echo.
echo  ==================================================
echo   推送成功
echo  ==================================================
echo.
echo  最后一步，开启 Pages：
echo.
echo    1. 打开 https://github.com/%GHUSER%/%REPO%/settings/pages
echo    2. Source 选 Deploy from a branch
echo    3. Branch 选 main，目录选 /docs
echo    4. Save，等 1~2 分钟
echo.
echo  网址：https://%GHUSER%.github.io/%REPO%/
echo.
echo  --------------------------------------------------
echo  手机上用 Safari 打开这个网址：
echo    分享 - 添加到主屏幕 - 添加
echo  --------------------------------------------------
echo.
pause