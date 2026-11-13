@echo off
setlocal
chcp 65001 >nul
title Physics 10-4 Grade ^& Debt Tracker

echo ======================================================================
echo    Physics 10-4 Grade ^& Debt Tracker (Real-Time Service)
echo ======================================================================
echo.

:: 1. Check Python
python --version >nul 2>&1
if errorlevel 1 (
    echo [ERROR] Python not found in PATH!
    echo Please install Python 3.10+ and add it to PATH.
    pause
    exit /b 1
)

:: 2. Check and install backend dependencies if needed
echo [1/3] Checking Python dependencies...
python -c "import fastapi, uvicorn, openpyxl, pydantic, httpx" >nul 2>&1
if errorlevel 1 (
    echo Installing dependencies from requirements.txt...
    python -m pip install -r requirements.txt
    if errorlevel 1 (
        echo [ERROR] Failed to install Python dependencies!
        pause
        exit /b 1
    )
) else (
    echo Python dependencies OK.
)

:: 3. Check frontend build
echo [2/3] Checking frontend build...
if not exist "frontend\dist\index.html" goto :build_frontend
echo Frontend build found (frontend\dist\index.html).
goto :start_server

:build_frontend
echo Frontend build not found. Building with npm...
cd frontend
call npm.cmd install
call npm.cmd run build
cd ..
if not exist "frontend\dist\index.html" (
    echo [WARNING] Frontend build failed or dist\index.html missing.
) else (
    echo Frontend built successfully!
)

:start_server
echo [3/3] Starting server...
echo.

:: Stop any stale server instance on port 8080 before launching
powershell -NoProfile -Command "Get-NetTCPConnection -LocalPort 8080 -ErrorAction SilentlyContinue | ForEach-Object { Stop-Process -Id $_.OwningProcess -Force -ErrorAction SilentlyContinue }" >nul 2>&1

:: Run the server and auto-open browser
python run.py

pause
