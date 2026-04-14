@echo off
setlocal
echo ============================
echo   Starting AI Service...
echo ============================

cd /d "%~dp0"

python --version >nul 2>&1
if %errorlevel% neq 0 (
    echo [ERROR] Python is not installed or not in PATH.
    echo Please install Python 3.10+ from python.org
    pause
    exit /b
)

if not exist "venv" (
    echo Creating virtual environment...
    python -m venv venv
)

call venv\Scripts\activate
echo Checking dependencies...
pip install -r requirements.txt

echo Starting Server...
:: Run uvicorn with reload for development
python -m uvicorn main:app --host 0.0.0.0 --port 5000 --reload
