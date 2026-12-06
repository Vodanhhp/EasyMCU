@echo off
chcp 65001 >nul
title EasyMCU - Keil C51 Local Agent
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Khong tim thay Node.js. Hay cai Node.js truoc.
  pause
  exit /b 1
)
if not defined KEIL_C51_BIN (
  if exist "C:\Keil_v5\C51\BIN\C51.EXE" set "KEIL_C51_BIN=C:\Keil_v5\C51\BIN"
  if exist "C:\Keil\C51\BIN\C51.EXE" set "KEIL_C51_BIN=C:\Keil\C51\BIN"
)
if not defined KEIL_C51_BIN (
  echo Khong tu tim thay Keil C51.
  echo Hay sua file start-keil-agent.bat va dat KEIL_C51_BIN den thu muc C51\BIN.
  pause
  exit /b 1
)
node easy-mcu-keil-agent.mjs
pause
