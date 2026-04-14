@echo off
setlocal
title SMART INTERVIEWER LAUNCHER

echo ====================================================
echo   SMART INTERVIEWER - AI SYSTEM LAUNCHER
echo ====================================================
echo.

:: 1. Check for Java
javac -version >nul 2>&1
if %errorlevel% neq 0 (
    echo [ERROR] Java JDK is not installed or not in PATH.
    echo Please install JDK 17+ and try again.
    pause
    exit /b
)
echo [OK] Java found.

:: 2. Check for Maven (mvn)
call mvn -version >nul 2>&1
if %errorlevel% == 0 (
    echo [OK] Maven found globally.
    set MVN_CMD=mvn
    goto :START_APP
)

echo [INFO] Maven not found globally. Checking local cache...

if not exist "%~dp0tools\maven" (
    echo [INFO] Downloading Portable Maven (This happens only once)...
    mkdir "%~dp0tools"
    powershell -Command "Invoke-WebRequest -Uri 'https://dlcdn.apache.org/maven/maven-3/3.9.6/binaries/apache-maven-3.9.6-bin.zip' -OutFile '%~dp0tools\maven.zip'"
    
    echo [INFO] Extracting Maven...
    powershell -Command "Expand-Archive -Path '%~dp0tools\maven.zip' -DestinationPath '%~dp0tools'"
    
    rem Rename folder if needed or just find it. 
    rem Usually extracts to apache-maven-3.9.6
)

set "MVN_CMD=%~dp0tools\apache-maven-3.9.6\bin\mvn.cmd"
echo [OK] Using Portable Maven at: %MVN_CMD%

:START_APP
echo.
echo [INFO] Starting Backend Server...
cd backend
start "SMART INTERVIEWER BACKEND" cmd /k "%MVN_CMD% spring-boot:run"
cd ..

echo [INFO] Starting AI Service...
start "SMART INTERVIEWER AI" cmd /k "call "%~dp0ai-service\run_ai.bat""

echo [INFO] Starting Frontend Server...
cd frontend
echo [INFO] Installing dependencies (if needed)...
if not exist "node_modules" (
    call npm install
)
start "SMART INTERVIEWER FRONTEND" cmd /k "npm run dev"
cd ..

echo.
echo ====================================================
echo   SYSTEM STARTED!
echo   Frontend: http://localhost:5173
echo   Backend:  http://localhost:8080
echo ====================================================
echo.
pause
