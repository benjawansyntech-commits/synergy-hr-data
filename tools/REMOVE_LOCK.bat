@echo off
setlocal
title Synergy - Remove Git Lock
color 0C

echo.
echo  ============================================================
echo    Remove stale Git lock file
echo  ============================================================
echo.

cd /d "%~dp0.."

if exist ".git\index.lock" (
    del /F /Q ".git\index.lock"
    echo  [OK] Removed .git\index.lock
) else (
    echo  [OK] No lock file found
)

if exist ".git\config.lock" (
    del /F /Q ".git\config.lock"
    echo  [OK] Removed .git\config.lock
)

if exist ".git\HEAD.lock" (
    del /F /Q ".git\HEAD.lock"
    echo  [OK] Removed .git\HEAD.lock
)

echo.
echo  Done! You can now run SAVE_CHECKPOINT.bat
echo.
pause
