@echo off
chcp 936 >nul
setlocal enabledelayedexpansion
title 小账本 - 装到 iPhone

rem ============================================================
rem  小账本 · Windows 端安装助手
rem
rem  用途：把 GitHub 编译出来的未签名 IPA，用你自己的 Apple ID
rem        签名并装到 iPhone 上。全程不需要 Mac。
rem
rem  依赖：Sideloadly（图形界面工具，本脚本只负责引导和检查）
rem ============================================================

cd /d "%~dp0"
set "IPA="
set "FOUND="

echo.
echo  ==================================================
echo    小账本 · 装到 iPhone
echo  ==================================================
echo.

rem ---------- 1. 找 IPA ----------
echo  [1/5] 找 IPA 文件…

if exist "%~dp0XiaoZhangBen-unsigned.ipa" (
  set "IPA=%~dp0XiaoZhangBen-unsigned.ipa"
) else (
  for %%F in ("%~dp0*.ipa") do (
    if not defined FOUND (
      set "FOUND=%%F"
      set "IPA=%%F"
    )
  )
)

if not defined IPA (
  echo.
  echo  [!] 当前文件夹里没有 .ipa 文件
  echo.
  echo  请先把 IPA 放到这个文件夹：
  echo    %~dp0
  echo.
  echo  下载地址（编译完成后）：
  echo    GitHub → 仓库 → Actions → 最新一次 Build IPA → Artifacts
  echo    或者在 Releases 页面直接下载
  echo.
  pause
  exit /b 1
)
echo       找到：!IPA!
echo.

rem ---------- 2. 检查 iTunes 依赖 ----------
echo  [2/5] 检查 iTunes 驱动…

set "ITUNES_OK="
if exist "%ProgramFiles%\Common Files\Apple\Mobile Device Support\AppleMobileDeviceService.exe" set "ITUNES_OK=1"
if exist "%ProgramFiles(x86)%\Common Files\Apple\Mobile Device Support\AppleMobileDeviceService.exe" set "ITUNES_OK=1"

if not defined ITUNES_OK (
  echo.
  echo  [!] 没有找到 Apple 移动设备驱动
  echo.
  echo  Sideloadly 需要它才能识别 iPhone。两种办法：
  echo    a^) 装 iTunes（微软商店搜 iTunes 即可，不用真的用 iTunes）
  echo    b^) 装 Apple Devices（微软商店，更轻）
  echo.
  echo  装完重启电脑再跑这个脚本。
  echo.
  pause
) else (
  echo       驱动就绪
)
echo.

rem ---------- 3. 检查 Sideloadly ----------
echo  [3/5] 检查 Sideloadly…

set "SIDELOADLY="
if exist "%LOCALAPPDATA%\Programs\Sideloadly\sideloadly.exe" set "SIDELOADLY=%LOCALAPPDATA%\Programs\Sideloadly\sideloadly.exe"
if exist "%ProgramFiles%\Sideloadly\sideloadly.exe" set "SIDELOADLY=%ProgramFiles%\Sideloadly\sideloadly.exe"
if exist "%ProgramFiles(x86)%\Sideloadly\sideloadly.exe" set "SIDELOADLY=%ProgramFiles(x86)%\Sideloadly\sideloadly.exe"

if defined SIDELOADLY (
  echo       找到：!SIDELOADLY!
) else (
  echo.
  echo  [!] 没装 Sideloadly
  echo.
  echo  它是一个免费的自签工具，Windows 上最省事的选择。
  echo  官网：https://sideloadly.io
  echo.
  set /p OPEN="  现在打开官网？(y/n) "
  if /i "!OPEN!"=="y" start "" "https://sideloadly.io"
  echo.
  echo  装好后再跑一次这个脚本。
  echo.
  pause
  exit /b 1
)
echo.

rem ---------- 4. 说明免费账号的限制 ----------
echo  [4/5] 签名前你需要知道的事
echo.
echo  --------------------------------------------------
echo   用免费 Apple ID 签名：
echo     · 有效期只有 7 天，到期要重新签一次
echo     · 同时最多装 3 个自签 App
echo     · 小组件可能不可用（App Group 被剥离）
echo.
echo   用付费开发者账号（99 美元/年）：
echo     · 有效期 1 年
echo     · 小组件正常工作
echo     · 可以上架 App Store
echo.
echo   建议：先用免费账号试通，觉得好用再考虑付费。
echo   * 不要用你的主 Apple ID，注册个小号更安全
echo  --------------------------------------------------
echo.
pause

rem ---------- 5. 启动 Sideloadly ----------
echo  [5/5] 启动 Sideloadly…
echo.
echo  接下来在 Sideloadly 界面里：
echo.
echo    1. iPhone 用数据线连电脑，手机上点「信任」
echo.
echo    2. 「IPA」那一栏选：
echo       !IPA!
echo.
echo    3. 「Apple ID」填你的（建议小号）
echo.
echo    4. 点 Start，输入密码
echo.
echo    5. 手机上：设置 → 通用 → VPN与设备管理
echo       找到你的开发者证书 → 信任
echo.
echo    6. 回到桌面，图标出现，可以用了
echo.
echo  --------------------------------------------------
echo.
echo  正在打开 Sideloadly 和 IPA 所在文件夹…
echo  （把 IPA 拖进 Sideloadly 窗口，或点 IPA 栏选文件）
echo.
start "" "!SIDELOADLY!"
timeout /t 2 >nul
explorer /select,"!IPA!"

echo.
echo  装好后跑一次 verify-install.bat 确认。
echo.
pause