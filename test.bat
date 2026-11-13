@echo off
setlocal
chcp 65001 >nul

echo ======================================================================
echo    Physics 10-4 Grade ^& Debt Tracker Tests
echo ======================================================================
echo.

python -m pytest backend/tests -v --tb=short

if errorlevel 1 (
    echo.
    echo [ERROR] Tests failed!
) else (
    echo.
    echo [SUCCESS] All 8 tests passed successfully!
)

echo.
pause
