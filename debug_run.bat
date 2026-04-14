@echo off
echo Debug Mode Started...
pause

echo Checking Java...
javac -version
echo Java Check Done.
pause

echo Checking Maven Wrapper...
if exist "backend\mvnw.cmd" (
    echo Maven Wrapper Found!
) else (
    echo Maven Wrapper NOT Found!
)
pause

echo Starting Backend...
cd backend
start "BACKEND" mvnw.cmd spring-boot:run
cd ..
pause

echo Starting Frontend...
cd frontend
start "FRONTEND" npm run dev
cd ..
pause
