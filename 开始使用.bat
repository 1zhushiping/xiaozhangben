@echo off
chcp 936 >nul
setlocal enabledelayedexpansion
title 小账本 - 本地服务

rem ============================================================
rem  小账本 · 一键把网页版装到手机上
rem
rem  为什么需要这个脚本：
rem    直接双击 index.html（file://）无法启用离线缓存，
rem    必须通过 http 服务访问。这个脚本负责起服务 + 报地址。
rem ============================================================

cd /d "%~dp0"

set "PORT=8080"
set "ROOT=%~dp0pwa"

if not exist "%ROOT%\index.html" (
  echo.
  echo  [?] 找不到 pwa\index.html
  echo      确认本脚本和 pwa 文件夹在同一层目录。
  echo.
  pause
  exit /b 1
)

rem ---------- 选运行时 ----------
set "PY="
where python >nul 2>nul
if not errorlevel 1 set "PY=python"
if not defined PY (
  if exist "D:\python\python.exe" set "PY=D:\python\python.exe"
)
if not defined PY (
  where node >nul 2>nul
  if not errorlevel 1 set "PY=NODE"
)

if not defined PY (
  echo.
  echo  [!] 没找到 Python 或 Node.js
  echo.
  echo  这台机器通常有 D:\python，如果路径变了请手动改这个脚本。
  echo  或者装 Node.js：https://nodejs.org
  echo.
  pause
  exit /b 1
)

echo.
echo  ==================================================
echo    小账本 · 本地服务
echo  ==================================================
echo.
echo  电脑上看：http://127.0.0.1:%PORT%
echo.
echo  手机上看（同一个 Wi-Fi，用 Safari 打开）：

rem ---------- 局域网 IP 探测 ----------
rem 这台机器有 Radmin VPN（26.x）和网易UU的 TAP 网卡在干扰，
rem ipconfig 会把它们的地址排在前面。用 PowerShell 挑出真实 Wi-Fi 的地址。
set "LANIP="
for /f "usebackq delims=" %%A in (`powershell -NoProfile -Command "Get-NetIPAddress -AddressFamily IPv4 ^| Where-Object { $_.IPAddress -notlike '127.*' -and $_.IPAddress -notlike '169.254.*' -and $_.InterfaceAlias -notmatch 'Radmin^|vEthernet^|Loopback^|Bluetooth^|WSL^|TAP' } ^| Sort-Object @{Expression={ if ($_.InterfaceAlias -match 'WLAN^|Wi-Fi^|无线') {0} else {1} }} ^| Select-Object -First 1 -ExpandProperty IPAddress"`) do (
  set "LANIP=%%A"
)

if defined LANIP (
  echo    http://!LANIP!:%PORT%
) else (
  echo    [没能自动识别网卡，请手动查：ipconfig]
)
echo.
echo  （如果上面显示的地址是 26.x 或 172.19.x 之类，那是 VPN 网卡，
echo    不是你的 Wi-Fi。真实地址应该在同一行显示「WLAN」或「无线局域网」。）
echo  --------------------------------------------------
echo   手机打开后：分享按钮 - 添加到主屏幕 - 添加
echo   之后从桌面图标进入就是全屏 App
echo  --------------------------------------------------
echo.
echo  按 Ctrl+C 停止
echo.

rem 等服务起来再开浏览器
start "" /b cmd /c "timeout /t 2 >nul & start http://127.0.0.1:%PORT%"

if "%PY%"=="NODE" (
  echo const http=require('http'),fs=require('fs'),path=require('path');
  echo const R=String.raw^`%ROOT%^`;
  echo http.createServer((q,r)=^>{let p=decodeURIComponent((q.url^|^|'/').split('?')[0]);if(p==='/')p='/index.html';const f=path.join(R,p);if(!fs.existsSync(f)){r.writeHead(404);r.end('nf');return;}const M={'.html':'text/html; charset=utf-8','.js':'application/javascript; charset=utf-8','.json':'application/json; charset=utf-8','.png':'image/png'};r.writeHead(200,{'content-type':M[path.extname(f)]^|^|'application/octet-stream'});fs.createReadStream(f).pipe(r);}^).listen(%PORT%,'0.0.0.0');
) > "%~dp0_serve.js"

if "%PY%"=="NODE" (
  node "%~dp0_serve.js"
) else (
  "%PY%" -m http.server %PORT% --bind 0.0.0.0 --directory "%ROOT%"
)

echo.
echo  服务已停止。
pause