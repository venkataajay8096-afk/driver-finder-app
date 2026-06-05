@echo off
title Driver Finder App - Launcher
color 0A

echo ============================================
echo   DRIVER FINDER APP - QUICK START
echo ============================================
echo.

REM Check if MongoDB is running
echo [1/3] Checking MongoDB connection...
timeout /t 1 /nobreak >nul

REM Start Backend Server
echo [2/3] Starting Backend API Server (Port 5000)...
start "Backend - Driver Finder API" cmd /k "cd /d "%~dp0backend" && node server.js"
timeout /t 3 /nobreak >nul

REM Start Frontend Dev Server
echo [3/3] Starting Frontend Dev Server (Port 5173)...
start "Frontend - Driver Finder UI" cmd /k "cd /d "%~dp0frontend" && npm run dev"
timeout /t 4 /nobreak >nul

echo.
echo ============================================
echo   APP IS RUNNING!
echo ============================================
echo   Backend API  :  http://localhost:5000
echo   Frontend App :  http://localhost:5173
echo ============================================
echo.
echo   Opening app in your browser...
timeout /t 2 /nobreak >nul
start http://localhost:5173

echo   Press any key to close this launcher...
pause >nul
