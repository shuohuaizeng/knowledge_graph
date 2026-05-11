@echo off
cd /d "%~dp0"
echo Installing dependencies...
"C:\Program Files\nodejs\npm.cmd" install
if %ERRORLEVEL% EQU 0 (
    echo Installation successful!
    echo Starting dev server...
    "C:\Program Files\nodejs\node.exe" "./node_modules/vite/bin/vite.js"
) else (
    echo Installation failed!
)
pause
