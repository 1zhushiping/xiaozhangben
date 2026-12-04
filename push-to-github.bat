@echo off
chcp 936 >nul
setlocal enabledelayedexpansion
title 小账本 - 推送到 GitHub Pages

rem ============================================================
rem  小账本 · 一键推送到 GitHub
rem
rem  做的事情：
rem    1. 检查远端是否已配置
rem    2. 推送到 GitHub
rem    3. 告诉你 Pages 怎么开
rem
rem  注意：推送需要 GitHub 授权。第一次会弹出浏览器让你登录，
rem        这一步必须你自己点，脚本没法代劳。
rem ============================================================

cd /d "%~dp0"

set "REPO=xiaozhangben"

echo.
echo  ==================================================
echo    小账本 · 推送到 GitHub Pages
echo  ==================================================
echo.

rem ---------- 检查 git ----------
where git >nul 2>nul
if errorlevel 1 (
  echo  [!] 没找到 git
  echo.
  echo  装一个：https://git-scm.com/download/win
  echo.
  pause
  exit /b 1
)

rem ---------- 检查是否已配置远端 ----------
set "HAS_REMOTE="
git remote get-url origin >nul 2>nul
if not errorlevel 1 set "HAS_REMOTE=1"

if defined HAS_REMOTE goto :remote_ready

echo  请输入你的 GitHub 用户名（不是邮箱，是网址里那个）：
echo.
set /p GHUSER="请输入用户名: "

if not defined GHUSER (
  echo.
  echo  [!] 没输入用户名，直接退出。
  echo      也可以不用这个脚本，手动敲两行命令：
  echo        git remote add origin https://github.com/你的用户名/xiaozhangben.git
  echo        git push -u origin main
  echo.
  pause
  exit /b 1
)

echo.
echo  将添加远端：
echo    https://github.com/%GHUSER%/%REPO%.git
echo.
echo  请确认你在 GitHub 上已经建好了这个仓库（Public，且不要勾选 Add a README）。
echo.
pause

git remote add origin "https://github.com/%GHUSER%/%REPO%.git"
if errorlevel 1 (
  echo.
  echo  [!] 添加远端失败。可能是这个远端已经存在。
  echo      删掉重来：git remote remove origin
  echo.
  pause
  exit /b 1
)

:remote_ready

echo.
echo  [1/3] 远端已配置：
git remote get-url origin
echo.

echo  [2/3] 开始推送…
echo.
echo  --------------------------------------------------
echo   接下来可能会弹出浏览器，让你登录 GitHub 授权。
echo   登录后回到这个窗口，推送会自动继续。
echo.
echo   如果没弹窗，看下面的提示手动操作。
echo  --------------------------------------------------
echo.

git push -u origin main
if errorlevel 1 (
  echo.
  echo  ==================================================
  echo   推送失败，常见原因：
  echo  ==================================================
  echo.
  echo  1. 仓库不存在
  echo     去 https://github.com/new 建一个叫 %REPO% 的 public 仓库
  echo     不要勾选 Add a README file
  echo.
  echo  2. 授权被拒
  echo     重新跑一次这个脚本，确保浏览器里点了授权
  echo.
  echo  3. 用户名填错了
  echo     删掉重来：git remote remove origin
  echo.
  pause
  exit /b 1
)

echo.
echo  ==================================================
echo   推送成功！
echo  ==================================================
echo.
echo  最后一步（只需做一次）：
echo.
echo    1. 打开 https://github.com/你的用户名/%REPO%/settings/pages
echo    2. Source 选 「Deploy from a branch」
echo    3. Branch 选 main，目录选 /docs，点 Save
echo    4. 等 1~2 分钟
echo.
echo  然后你的地址就是：
echo    https://你的用户名.github.io/%REPO%/
echo.
echo  --------------------------------------------------
echo  手机上用 Safari 打开这个地址：
echo    点底部「分享」- 添加到主屏幕 - 添加
echo  之后从桌面图标进入就是全屏 App，断网也能用。
echo  --------------------------------------------------
echo.
pause