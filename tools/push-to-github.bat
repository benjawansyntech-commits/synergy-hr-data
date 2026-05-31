@echo off
REM ═══════════════════════════════════════════════════════════════
REM Synergy HR — Push to GitHub
REM Repo: https://github.com/benjawansyntech-commits/synergy-hr-data
REM ═══════════════════════════════════════════════════════════════

echo.
echo ╔═══════════════════════════════════════════════════════════════╗
echo ║   SYNERGY HR — Push to GitHub                                ║
echo ║   Target: github.com/benjawansyntech-commits/synergy-hr-data ║
echo ╚═══════════════════════════════════════════════════════════════╝
echo.

cd /d C:\synergy-app

REM Step 1 — ลบ stale lock file ที่ค้างจาก session ก่อน
if exist .git\index.lock (
    echo [1/6] Removing stale lock file...
    del /F /Q .git\index.lock
    echo       Done.
) else (
    echo [1/6] No lock file. OK.
)
echo.

REM Step 2 — เช็ค remote
echo [2/6] Checking current git remote...
git remote -v
echo.

REM Step 3 — เพิ่ม remote ถ้ายังไม่มี
echo [3/6] Adding GitHub remote (origin)...
git remote remove origin 2^>nul
git remote add origin https://github.com/benjawansyntech-commits/synergy-hr-data.git
git remote -v
echo.

REM Step 4 — Stage + commit
echo [4/6] Staging all changes...
git add .
echo.
echo Files to be committed:
git status --short
echo.

echo [5/6] Committing...
git commit -m "v18 — KPI Sheet + Training Catalog + Document Library + 3 new HR tabs (Discipline/Appraisal/AI Adoption)"
echo.

REM Step 5 — Push
echo [6/6] Pushing to GitHub...
echo.
echo ⚠ ระบบจะถาม GitHub credentials:
echo   - Username: benjawansyntech-commits  (หรือ email)
echo   - Password: ใช้ Personal Access Token (PAT) ไม่ใช่ password ปกติ
echo   - สร้าง PAT ที่: https://github.com/settings/tokens
echo.
git push -u origin main

echo.
echo ╔═══════════════════════════════════════════════════════════════╗
echo ║   เสร็จเรียบร้อย!                                              ║
echo ║   ตรวจสอบที่: https://github.com/benjawansyntech-commits/...   ║
echo ╚═══════════════════════════════════════════════════════════════╝
pause
