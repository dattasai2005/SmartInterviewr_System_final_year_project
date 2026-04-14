@echo off
setlocal enabledelayedexpansion

echo ==========================================
echo   SMART INTERVIEWER - AUTO SETUP (FULL)
echo ==========================================
echo.

:: 1. Define Paths
set "PROJECT_ROOT=%~dp0"
set "MAVEN_DIR=%PROJECT_ROOT%tools\apache-maven-3.9.6"
set "MAVEN_BIN=%MAVEN_DIR%\bin\mvn.cmd"

:: 2. Check Node.js (Frontend)
echo [1/5] Checking Node.js...
node -v >nul 2>&1
if %errorlevel% neq 0 (
    echo [ERROR] Node.js is not installed! Please install Node.js from nodejs.org
    pause
    exit /b
)
echo    - Node.js found.

:: 3. Check Python (AI Service)
echo [2/5] Checking Python...
python --version >nul 2>&1
if %errorlevel% neq 0 (
    echo [ERROR] Python is not installed! Please install Python from python.org
    pause
    exit /b
)
echo    - Python found.

:: 4. Check Ollama
echo [3/5] Checking Ollama...
ollama --version >nul 2>&1
if %errorlevel% neq 0 (
    echo [WARNING] Ollama is not installed or not in PATH!
    echo    Please install Ollama from https://ollama.ai
    echo    After installation, run: ollama pull llama3
    pause
    exit /b
)

:: Check if Ollama is running
tasklist /FI "IMAGENAME eq ollama.exe" 2>NUL | find /I /N "ollama.exe">NUL
if "%ERRORLEVEL%"=="1" (
    echo    - Starting Ollama service...
    start "" ollama serve
    timeout /t 3 /nobreak >nul
) else (
    echo    - Ollama is already running.
)

:: 5. Check/Install Maven (Backend)
echo [4/5] Checking Maven...

if not exist "%MAVEN_BIN%" (
    echo    - Maven not found locally. Downloading...
    
    if not exist "%PROJECT_ROOT%tools" mkdir "%PROJECT_ROOT%tools"
    cd "%PROJECT_ROOT%tools"
    
    :: Use curl to download
    curl -L -o maven.zip https://repo.maven.apache.org/maven2/org/apache/maven/apache-maven/3.9.6/apache-maven-3.9.6-bin.zip
    
    echo    - Extracting Maven...
    tar -xf maven.zip
    
    :: Cleanup
    del maven.zip
    cd ..
)

if exist "%MAVEN_BIN%" (
    echo    - Maven is ready.
) else (
    echo [ERROR] Failed to set up Maven.
    pause
    exit /b
)

:: 6. Start All Services
echo.
echo [5/5] Starting All Services...
echo.

:: Start AI Service (Python FastAPI)
echo    - Starting AI Service...
cd "%PROJECT_ROOT%ai-service"
if not exist "venv" (
    echo    - Creating Python virtual environment...
    python -m venv venv
)
start "AI SERVICE (FastAPI)" cmd /k "venv\Scripts\activate && pip install -r requirements.txt >nul 2>&1 && python main.py"

:: Wait a moment for AI service to initialize
timeout /t 2 /nobreak >nul

:: Start Backend (Spring Boot)
echo    - Starting Backend...
start "BACKEND SERVER (Spring Boot)" cmd /k ""%MAVEN_BIN%" -f "%PROJECT_ROOT%backend\pom.xml" spring-boot:run"

:: Start Frontend (React)
echo    - Starting Frontend...
cd "%PROJECT_ROOT%frontend"
if not exist "node_modules" (
    echo    - Installing Frontend Dependencies...
    call npm install
)
start "FRONTEND SERVER (React)" cmd /k "npm run dev"

echo.
echo ==========================================
echo   ALL SERVICES STARTED!
echo ==========================================
echo.
echo   Three new windows opened:
echo   1. AI Service (Python)   - http://localhost:5000
echo   2. Backend (Spring Boot) - http://localhost:8080
echo   3. Frontend (React)      - http://localhost:5173
echo.
echo   Ollama is running in the background.
echo.
echo   IMPORTANT: Don't close any of the windows!
echo ==========================================
pause
