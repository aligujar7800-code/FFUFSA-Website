@echo off
setlocal enabledelayedexpansion
title Update and Deploy FFUFSA (RDP)

:: Prevent self-modification file pointer corruption during git pull
if "%~dp0" neq "%TEMP%\" (
    copy /y "%~f0" "%TEMP%\ffufsa_update_runner.bat" >nul
    "%TEMP%\ffufsa_update_runner.bat" "%CD%" %*
    exit /b
)

:: Set working directory back to project folder
if not "%~1"=="" cd /d "%~1"

echo ========================================================
echo          UPDATE AND DEPLOY FFUFSA ON RDP (PORT 3001)
echo ========================================================
echo.

:: -----------------------------------------------------------------
:: CONFIGURATION (Loaded dynamically from .env if present)
:: -----------------------------------------------------------------
set "REPO_OWNER=aligujar7800-code"
set "REPO_NAME=FFUFSA-Website"
set "BRANCH=main"
set "APP_PORT=3001"
set "PM2_APP_NAME=ffufsa-website"
set "GITHUB_TOKEN="

if exist ".env" (
    for /f "usebackq eol=# tokens=1* delims==" %%i in (".env") do (
        set "ENV_KEY=%%i"
        set "ENV_VAL=%%j"
        if /i "!ENV_KEY!"=="GITHUB_TOKEN" set "GITHUB_TOKEN=!ENV_VAL!"
        if /i "!ENV_KEY!"=="REPO_OWNER" set "REPO_OWNER=!ENV_VAL!"
        if /i "!ENV_KEY!"=="REPO_NAME" set "REPO_NAME=!ENV_VAL!"
        if /i "!ENV_KEY!"=="BRANCH" set "BRANCH=!ENV_VAL!"
        if /i "!ENV_KEY!"=="APP_PORT" set "APP_PORT=!ENV_VAL!"
        if /i "!ENV_KEY!"=="PORT" set "APP_PORT=!ENV_VAL!"
    )
)

:: Optional token argument as 2nd param
if not "%~2"=="" set "GITHUB_TOKEN=%~2"

:: Check Git
where git >nul 2>&1
if %ERRORLEVEL% neq 0 (
    echo [ERROR] Git is not installed or not found in PATH on this RDP.
    pause
    exit /b 1
)

:: Check Node.js / NPM
where npm >nul 2>&1
if %ERRORLEVEL% neq 0 (
    echo [ERROR] Node.js/NPM is not installed or not found in PATH on this RDP.
    pause
    exit /b 1
)

echo.
echo [1/6] Pulling latest code from GitHub...
:: Always keep origin URL clean (never persist tokens inside .git/config)
git remote set-url origin https://github.com/%REPO_OWNER%/%REPO_NAME%.git

if not "%GITHUB_TOKEN%"=="" (
    for /f "usebackq tokens=*" %%h in (`powershell -NoProfile -Command "[Convert]::ToBase64String([Text.Encoding]::ASCII.GetBytes('x-access-token:' + $env:GITHUB_TOKEN))"`) do set "GIT_AUTH_B64=%%h"
    git -c "http.extraheader=AUTHORIZATION: basic !GIT_AUTH_B64!" fetch origin %BRANCH%
    set "FETCH_RC=!ERRORLEVEL!"
    set "GIT_AUTH_B64="
) else (
    git fetch origin %BRANCH%
    set "FETCH_RC=!ERRORLEVEL!"
)

if !FETCH_RC! neq 0 (
    echo [ERROR] Failed to fetch from GitHub repository. Verify your token/network.
    pause
    exit /b 1
)

git reset --hard origin/%BRANCH%
if %ERRORLEVEL% neq 0 (
    echo [ERROR] Failed to reset to origin/%BRANCH%.
    pause
    exit /b 1
)

:: Create .env from template if missing
if not exist .env (
    if exist .env.example (
        copy .env.example .env >nul
    )
)

echo.
echo [2/6] Installing dependencies...
call npm install
if %ERRORLEVEL% neq 0 (
    echo [ERROR] npm install encountered an error.
    pause
    exit /b 1
)

echo.
echo [3/6] Initializing ffufsa database schema...
call npm run db:init
if %ERRORLEVEL% neq 0 (
    echo [ERROR] Database initialization failed.
    pause
    exit /b 1
)

echo.
echo [4/6] Building FFUFSA portal for production...
call npm run build
if %ERRORLEVEL% neq 0 (
    echo [ERROR] Portal build failed.
    pause
    exit /b 1
)

echo.
echo [5/6] Updating PM2 process...
where pm2 >nul 2>&1
if %ERRORLEVEL% neq 0 (
    echo [!] PM2 is not found globally. Installing pm2 globally...
    call npm install -g pm2
)

call pm2 describe %PM2_APP_NAME% >nul 2>&1
if %ERRORLEVEL% equ 0 (
    call pm2 restart ecosystem.config.cjs --update-env
) else (
    call pm2 start ecosystem.config.cjs
)

call pm2 save

echo.
echo [6/6] PM2 Status:
call pm2 list

echo.
echo ========================================================
echo   [SUCCESS] FFUFSA deployment complete!
echo   Application running at: http://localhost:%APP_PORT%
echo ========================================================
echo.
pause
