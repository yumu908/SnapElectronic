@echo off
title SnapElectronic Build System

echo ===================================================
echo Building SnapElectronic Desktop Application
echo ===================================================
echo.

if not exist node_modules\electron (
    echo Installing electron and electron-builder dependencies...
    call npm install electron@^29.1.0 electron-builder@^24.13.3 --save-dev
)

echo Packaging Windows EXE installer and Portable version...
call npx electron-builder --win nsis portable

echo.
echo ===================================================
echo Build Completed! EXE files generated in dist directory
echo ===================================================
echo.
pause
