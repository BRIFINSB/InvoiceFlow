@echo off
set "PATH=D:\nodejs;%PATH%"
cd /d "%~dp0frontend"
call npm.cmd install --cache "%~dp0tools\npm-cache"
if errorlevel 1 exit /b 1
call npm.cmd run dev
