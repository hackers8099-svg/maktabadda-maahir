@echo off
title Maktabat Almahir
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Node.js is not installed. Install it from https://nodejs.org then open this file again.
  pause
  exit /b 1
)
node start.mjs
if errorlevel 1 pause
