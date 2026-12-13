@echo off
:: Navigate to the folder where this batch file is located
cd /d "%~dp0"

echo Starting server...
:: Run node server.js in the background (starts a new window)
start "" node server.js

:: Wait for 2 seconds to allow server to start
timeout /t 2 >nul

echo Opening website in Google Chrome...
:: Open Google Chrome directly
start chrome http://localhost:3001
