@echo off
setlocal
title Synergy - Open in Incognito (no cache)
color 0A

echo.
echo  ============================================================
echo    Opening Synergy HTML in Chrome Incognito mode
echo    (bypasses all browser cache)
echo  ============================================================
echo.

pushd "%~dp0.."
set "FILE=%CD%\Synergy-Employee-DB.html"
popd
set "URL=file:///%FILE:\=/%"

echo  File: %FILE%
echo.

REM Try common Chrome locations
set "CHROME1=%ProgramFiles%\Google\Chrome\Application\chrome.exe"
set "CHROME2=%ProgramFiles(x86)%\Google\Chrome\Application\chrome.exe"
set "CHROME3=%LocalAppData%\Google\Chrome\Application\chrome.exe"

if exist "%CHROME1%" (
    echo Opening with: %CHROME1%
    start "" "%CHROME1%" --incognito "%URL%"
) else if exist "%CHROME2%" (
    echo Opening with: %CHROME2%
    start "" "%CHROME2%" --incognito "%URL%"
) else if exist "%CHROME3%" (
    echo Opening with: %CHROME3%
    start "" "%CHROME3%" --incognito "%URL%"
) else (
    echo  [ERROR] Chrome not found in standard locations.
    echo  Please open manually in incognito mode (Ctrl+Shift+N)
    echo  Then navigate to:
    echo      %URL%
)

echo.
timeout /t 3 >nul
exit
