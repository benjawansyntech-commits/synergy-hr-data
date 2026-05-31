@echo off
setlocal
title Synergy - Setup Git Backup
color 0A

echo.
echo  ============================================================
echo    Synergy Employee DB - Setup Git Backup System
echo  ============================================================
echo.

cd /d "%~dp0.."

echo  [Step 1/6] Checking Git installation...
where git >nul 2>&1
if errorlevel 1 (
    echo.
    echo  [ERROR] Git is not installed.
    echo.
    echo  Please download Git first:
    echo      https://git-scm.com/download/win
    echo.
    echo  After installing, run this file again.
    echo.
    pause
    exit /b 1
)
echo  [OK] Git is installed.
echo.

echo  [Step 2/6] Cleaning old .git folder if any...
if exist ".git" (
    rmdir /S /Q ".git" 2>nul
    echo  [OK] Old .git removed.
) else (
    echo  [OK] No old .git found.
)
echo.

echo  [Step 3/6] Initializing new git repository...
git init -b main
if errorlevel 1 (
    echo  [ERROR] git init failed.
    pause
    exit /b 1
)
echo  [OK] Git repository created.
echo.

echo  [Step 4/6] Configuring user...
git config user.email "hrsyngroup@gmail.com"
git config user.name "Synergy HR"
echo  [OK] User configured.
echo.

echo  [Step 5/6] Staging all files (excluding node_modules)...
git add -A
echo  [OK] Files staged.
echo.

echo  [Step 6/6] Creating first commit (Phase 3 working baseline)...
git commit -m "Phase 3 working baseline: FM 14/11, Training Center, Career Framework, POSSIBLE"
if errorlevel 1 (
    echo  [WARN] Commit may have issues. Check manually.
) else (
    echo  [OK] First commit created.
)
echo.

echo  ============================================================
echo                       SUCCESS - DONE!
echo  ============================================================
echo.
echo  Your project now has a checkpoint for Phase 3.
echo.
echo  View history:
git log --oneline
echo.
echo  To save a new checkpoint anytime, run:
echo      SAVE_CHECKPOINT.bat
echo.
echo  To rollback to last checkpoint, run:
echo      ROLLBACK_TO_LAST_CHECKPOINT.bat
echo.
pause
