@echo off
setlocal
title Synergy - Fix Lock + Restore App.jsx
color 0E

echo.
echo  ============================================================
echo    FIX AND RESTORE
echo  ============================================================
echo.

cd /d "%~dp0.."

echo  [Step 1/3] Removing stale lock file...
if exist ".git\index.lock" (
    del /F /Q ".git\index.lock"
    echo  [OK] Lock file removed.
) else (
    echo  [OK] No lock file found.
)
echo.

echo  [Step 2/3] Checking git status...
git status -s
echo.

echo  [Step 3/3] Restoring src/App.jsx from last checkpoint...
git checkout HEAD -- src/App.jsx

if errorlevel 1 (
    echo.
    echo  [ERROR] Restore failed. Try running git commands manually:
    echo      cd C:\synergy-app
    echo      del .git\index.lock
    echo      git checkout HEAD -- src/App.jsx
) else (
    echo.
    echo  ============================================================
    echo                    RESTORE COMPLETE!
    echo  ============================================================
    echo.
    echo  src/App.jsx restored to last Git checkpoint.
    echo  Other files were NOT affected.
)
echo.
pause
