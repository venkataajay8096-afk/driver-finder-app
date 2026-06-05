@echo off
title Driver Finder App - Run
color 0B

echo ============================================
echo   DRIVER FINDER APP - RUNNING
echo ============================================
echo.

echo Starting Backend (Express + MongoDB)...
start "API Server" cmd /k "cd /d "%~dp0backend" && node server.js"

echo Starting Frontend (React + Vite)...
start "UI Server" cmd /k "cd /d "%~dp0frontend" && npm run dev"

echo.
echo Both servers launched in separate windows.
echo   Backend:   http://localhost:5000
echo   Frontend:  http://localhost:5173
echo.
pause
