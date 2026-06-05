@echo off
title Driver Finder App - Debug Mode
color 0E

echo ============================================
echo   DRIVER FINDER APP - DEBUG MODE
echo ============================================
echo.

echo [DEBUG] Checking environment...
echo   Node version:
node --version
echo   NPM version:
npm --version
echo.

echo [DEBUG] Testing Backend API connection...
echo   Starting backend with debug logging...
start "DEBUG - Backend API" cmd /k "cd /d "%~dp0backend" && set NODE_ENV=development && set DEBUG=* && node server.js"

timeout /t 3 /nobreak >nul

echo [DEBUG] Starting Frontend with verbose output...
start "DEBUG - Frontend" cmd /k "cd /d "%~dp0frontend" && npm run dev -- --debug"

echo.
echo ============================================
echo   DEBUG MODE ACTIVE
echo ============================================
echo   Backend Logs : Check "DEBUG - Backend API" window
echo   Frontend Logs: Check "DEBUG - Frontend" window
echo   API Endpoint :  http://localhost:5000
echo   App URL      :  http://localhost:5173
echo ============================================
echo.
echo [TIP] Check each window for detailed error logs.
echo.
pause
