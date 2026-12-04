@echo off
chcp 936 >nul
setlocal enabledelayedexpansion
title 诊断

cd /d "%~dp0"
set "LOG=%~dp0diag-log.txt"

> "%LOG%" echo ============ 诊断开始 ============
>>"%LOG%" echo 时间: %date% %time%
>>"%LOG%" echo 目录: %cd%
>>"%LOG%" echo.

rem ---- 1. 看 git 在不在 ----
>>"%LOG%" echo [1] 检查 git
where git >nul 2>nul
if errorlevel 1 (
  >>"%LOG%" echo   git 未找到
) else (
  for /f "tokens=*" %%A in ('git --version 2^>^&1') do >>"%LOG%" echo   %%A
)
>>"%LOG%" echo.

rem ---- 2. 看仓库状态 ----
>>"%LOG%" echo [2] 检查仓库
git rev-parse --is-inside-work-tree >nul 2>nul
if errorlevel 1 (
  >>"%LOG%" echo   不是 git 仓库
) else (
  >>"%LOG%" echo   是 git 仓库
  for /f "tokens=*" %%A in ('git branch --show-current 2^>^&1') do >>"%LOG%" echo   当前分支: %%A
  for /f "tokens=*" %%A in ('git remote get-url origin 2^>^&1') do >>"%LOG%" echo   远端: %%A
  for /f "tokens=*" %%A in ('git log --oneline -1 2^>^&1') do >>"%LOG%" echo   最近提交: %%A
)
>>"%LOG%" echo.

rem ---- 3. 看文件是否都在 ----
>>"%LOG%" echo [3] 关键文件
for %%F in ("docs\index.html" "docs\app.js" "docs\sw.js" ".git\HEAD") do (
  if exist "%%~F" (
    >>"%LOG%" echo   存在: %%F
  ) else (
    >>"%LOG%" echo   缺失: %%F
  )
)
>>"%LOG%" echo.

rem ---- 4. 模拟一次推送检查（不真推） ----
>>"%LOG%" echo [4] 远端连通性
for /f "tokens=*" %%A in ('git ls-remote --heads origin 2^>^&1') do (
  >>"%LOG%" echo   %%A
)
>>"%LOG%" echo.

>>"%LOG%" echo ============ 诊断结束 ============

echo.
echo  诊断完成，结果存在：
echo    %LOG%
echo.
echo  窗口不会自动关，按任意键结束。
echo.
type "%LOG%"
pause