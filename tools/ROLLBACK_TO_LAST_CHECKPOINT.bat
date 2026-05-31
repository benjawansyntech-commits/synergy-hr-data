@echo off
setlocal
title Synergy - Rollback
color 0E

echo.
echo  ============================================================
echo    ROLLBACK - Restore last working version
echo  ============================================================
echo.
echo  This will:
echo    - Discard all changes since last checkpoint
echo    - Restore files to the last saved version
echo.
echo  WARNING: Uncommitted changes will be lost!
echo.

cd /d "%~dp0.."

REM Remove stale lock file if exists
if exist ".git\index.lock" (
    echo  [Auto-fix] Removing stale lock file...
    del /F /Q ".git\index.lock" 2>nul
    echo.
)

set /p CONFIRM="Type YES and press Enter to confirm rollback: "
if /I not "%CONFIRM%"=="YES" (
    echo.
    echo  [CANCELLED]
    pause
    exit /b 0
)

echo.
echo  Rolling back...
git reset --hard HEAD
git clean -fd

echo.
echo  ============================================================
echo                    ROLLBACK COMPLETE
echo  ============================================================
echo.
echo  Restored to:
git log --oneline -1
echo.
pause
