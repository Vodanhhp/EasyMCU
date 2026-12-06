@echo off
cd /d "%~dp0"
if not exist node_modules (
  echo Dang cai dat thu vien doc Proteus...
  call npm.cmd install
  if errorlevel 1 pause & exit /b 1
)
call npm.cmd run build
if errorlevel 1 pause & exit /b 1
call npm.cmd start
pause
