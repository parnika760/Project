@echo off
echo Starting FruitGuard AI...
echo.

REM Start backend
echo [1/2] Starting FastAPI backend on port 8000...
start cmd /k "cd backend && python main.py"

REM Wait a moment for backend to start
timeout /t 3 /nobreak

REM Start frontend
echo [2/2] Starting React frontend on port 5173...
start cmd /k "npm run dev"

echo.
echo FruitGuard AI is starting!
echo Frontend: http://localhost:5173
echo Backend API: http://localhost:8000
echo API Docs: http://localhost:8000/docs
echo.
pause
