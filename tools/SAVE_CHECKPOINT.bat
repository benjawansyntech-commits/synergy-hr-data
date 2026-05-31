@echo off
setlocal
title Synergy - Save Checkpoint
color 0B

echo.
echo  ============================================================
echo    SAVE CHECKPOINT - Save current working version
echo  ============================================================
echo.

cd /d "%~dp0.."

REM Remove stale lock file if exists
if exist ".git\index.lock" (
    echo  [Auto-fix] Removing stale lock file...
    del /F /Q ".git\index.lock" 2>nul
    echo.
)

set /p MSG="Description (e.g. 'Phase 4 complete'): "
if "%MSG%"=="" set MSG=Manual checkpoint

git add -A
git commit -m "%MSG%"

if errorlevel 1 (
    echo.
    echo  [WARN] No changes to commit, or commit failed.
) else (
    echo.
    echo  [OK] Checkpoint saved:
    git log --oneline -1
)
echo.
pause
