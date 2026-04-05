#!/bin/bash

echo "Starting FruitGuard AI..."
echo ""

# Check if Python is installed
if ! command -v python3 &> /dev/null; then
    echo "Python 3 is not installed. Please install Python 3.8+ first."
    exit 1
fi

# Check if Node.js is installed
if ! command -v node &> /dev/null; then
    echo "Node.js is not installed. Please install Node.js 16+ first."
    exit 1
fi

# Create Python virtual environment if it doesn't exist
if [ ! -d "backend/venv" ]; then
    echo "[Setup] Creating Python virtual environment..."
    python3 -m venv backend/venv
fi

# Activate virtual environment
source backend/venv/bin/activate

# Install Python dependencies
if ! python3 -c "import fastapi" 2>/dev/null; then
    echo "[Setup] Installing Python dependencies..."
    pip install -r backend/requirements.txt
fi

# Install Node dependencies
if [ ! -d "node_modules" ]; then
    echo "[Setup] Installing Node.js dependencies..."
    npm install
fi

echo ""
echo "[1/2] Starting FastAPI backend on port 8000..."
cd backend
python main.py &
BACKEND_PID=$!
cd ..

# Wait for backend to start
sleep 3

echo "[2/2] Starting React frontend on port 5173..."
npm run dev &
FRONTEND_PID=$!

echo ""
echo "FruitGuard AI is starting!"
echo "Frontend: http://localhost:5173"
echo "Backend API: http://localhost:8000"
echo "API Docs: http://localhost:8000/docs"
echo ""
echo "Press Ctrl+C to stop both servers..."
echo ""

# Wait for both processes
wait $BACKEND_PID $FRONTEND_PID
