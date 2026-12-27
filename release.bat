@echo off
setlocal enabledelayedexpansion
title Release FFUFSA to GitHub

echo ========================================================
echo            RELEASE FFUFSA TO GITHUB
echo ========================================================
echo.

:: Check git installation
where git >nul 2>&1
if %ERRORLEVEL% neq 0 (
    echo [ERROR] Git is not installed or not found in PATH.
    pause
    exit /b 1
)

:: -----------------------------------------------------------------
:: CONFIGURATION (Loaded dynamically from .env if present)
:: -----------------------------------------------------------------
set "REPO_OWNER=aligujar7800-code"
set "REPO_NAME=FFUFSA-Website"
set "GITHUB_TOKEN="

if exist ".env" (
    for /f "usebackq eol=# tokens=1* delims==" %%i in (".env") do (
        set "ENV_KEY=%%i"
        set "ENV_VAL=%%j"
        if /i "!ENV_KEY!"=="GITHUB_TOKEN" set "GITHUB_TOKEN=!ENV_VAL!"
        if /i "!ENV_KEY!"=="REPO_OWNER" set "REPO_OWNER=!ENV_VAL!"
        if /i "!ENV_KEY!"=="REPO_NAME" set "REPO_NAME=!ENV_VAL!"
    )
)

:: Get commit message from command line argument or user prompt
set "COMMIT_MSG=%~1"
if "%COMMIT_MSG%"=="" (
    set /p "COMMIT_MSG=Enter commit message (Press Enter for default): "
)
if "%COMMIT_MSG%"=="" (
    set "COMMIT_MSG=Update FFUFSA - %date% %time%"
)

echo.
echo [1/3] Staging changes...
git add .

:: Security Safeguard: Ensure secret .env files are never staged or committed
git reset HEAD .env .env.local .env.*.local .env.development .env.production >nul 2>&1
if exist ".env.example" git add .env.example >nul 2>&1

:: Double check staging area for .env / .env.local
git diff --cached --name-only | findstr /i /r "^\.env$ ^\.env\.local$" >nul
if %ERRORLEVEL% equ 0 (
    echo.
    echo ========================================================
    echo   [CRITICAL] .env file was staged for commit!
    echo   Aborting release to protect credentials.
    echo ========================================================
    git reset HEAD .env .env.local >nul 2>&1
    pause
    exit /b 1
)

echo.
echo [2/3] Committing changes...
git commit -m "%COMMIT_MSG%"
if %ERRORLEVEL% neq 0 (
    echo [INFO] No new changes to commit or commit skipped.
)

:: Detect active branch
for /f "tokens=*" %%a in ('git rev-parse --abbrev-ref HEAD 2^>nul') do set "BRANCH=%%a"
if "%BRANCH%"=="" set "BRANCH=main"

:: Always keep origin URL clean (never persist tokens inside .git/config)
git remote set-url origin https://github.com/%REPO_OWNER%/%REPO_NAME%.git

echo.
echo [3/3] Pulling latest changes and pushing to GitHub (branch: %BRANCH%)...
if not "%GITHUB_TOKEN%"=="" (
    for /f "usebackq tokens=*" %%h in (`powershell -NoProfile -Command "[Convert]::ToBase64String([Text.Encoding]::ASCII.GetBytes('x-access-token:' + $env:GITHUB_TOKEN))"`) do set "GIT_AUTH_B64=%%h"
    git -c "http.extraheader=AUTHORIZATION: basic !GIT_AUTH_B64!" pull --rebase origin %BRANCH%
    git -c "http.extraheader=AUTHORIZATION: basic !GIT_AUTH_B64!" push origin %BRANCH%
    set "GIT_AUTH_B64="
) else (
    git pull --rebase origin %BRANCH%
    git push origin %BRANCH%
)

if %ERRORLEVEL% equ 0 (
    echo.
    echo ========================================================
    echo   [SUCCESS] FFUFSA code successfully released to GitHub!
    echo ========================================================
) else (
    echo.
    echo ========================================================
    echo   [ERROR] Push failed! Check your credentials or network.
    echo ========================================================
)

echo.
pause
