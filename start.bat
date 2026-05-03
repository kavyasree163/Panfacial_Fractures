@echo off
title FracturePlan AI - Launcher

echo.
echo  ==========================================
echo   FracturePlan AI - Launcher
echo  ==========================================
echo.
echo  Choose what to start:
echo.
echo   [1] API Server only
echo   [2] Mobile app (Expo)
echo   [3] Web app (browser)
echo   [4] API Server + Mobile app  (2 windows)
echo   [5] API Server + Web app     (2 windows)
echo   [6] Install dependencies
echo   [0] Exit
echo.
set /p choice="Enter choice: "

if "%choice%"=="1" goto api
if "%choice%"=="2" goto mobile
if "%choice%"=="3" goto web
if "%choice%"=="4" goto both_mobile
if "%choice%"=="5" goto both_web
if "%choice%"=="6" goto install
if "%choice%"=="0" exit
echo Invalid choice. & pause & goto :eof

:api
echo Starting API server...
start "API Server" cmd /k "pnpm api"
goto end

:mobile
echo Starting Expo (mobile)...
start "Expo Mobile" cmd /k "pnpm app"
goto end

:web
echo Starting Expo (web)...
start "Expo Web" cmd /k "pnpm --filter @workspace/fracture-planner run web"
goto end

:both_mobile
echo Starting API server + mobile app...
start "API Server" cmd /k "pnpm api"
timeout /t 2 /nobreak >nul
start "Expo Mobile" cmd /k "pnpm app"
goto end

:both_web
echo Starting API server + web app...
start "API Server" cmd /k "pnpm api"
timeout /t 2 /nobreak >nul
start "Expo Web" cmd /k "pnpm --filter @workspace/fracture-planner run web"
goto end

:install
echo Installing all dependencies...
pnpm install
echo Done.
pause
goto :eof

:end
echo.
echo Started. Check the new terminal window(s).
pause
