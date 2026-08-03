@echo off
setlocal
title Synergy - Restore App.jsx from Git
color 0E

echo.
echo  ============================================================
echo    RESTORE - Restore src/App.jsx from last Git checkpoint
echo  ============================================================
echo.
echo  Will restore src/App.jsx to the version saved in Git
echo  Other files will NOT be affected.
echo.

cd /d "%~dp0.."

echo  Restoring src/App.jsx...
git checkout HEAD -- src/App.jsx

if errorlevel 1 (
    echo.
    echo  [ERROR] Restore failed.
) else (
    echo.
    echo  ============================================================
    echo                    RESTORE COMPLETE!
    echo  ============================================================
    echo.
    echo  src/App.jsx is back to the last Git version.
)
echo.
pause
