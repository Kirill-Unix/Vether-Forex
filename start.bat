@echo off
echo 🚀 Starting Vether Forex...
echo.

REM Check Docker
docker --version >nul 2>&1
if %errorlevel% neq 0 (
    echo ❌ Docker is not installed. Please install Docker first.
    pause
    exit /b 1
)

REM Start PostgreSQL
echo 📦 Starting PostgreSQL...
docker-compose up -d
timeout /t 3 /nobreak >nul

REM Setup Backend
echo.
echo 🔧 Setting up Backend...
cd backend

if not exist "venv" (
    echo Creating virtual environment...
    python -m venv venv
)

call venv\Scripts\activate.bat
pip install -r requirements.txt >nul 2>&1

echo ✅ Backend ready!
cd ..

REM Setup Frontend
echo.
echo 🎨 Setting up Frontend...
cd frontend

if not exist "node_modules" (
    echo Installing dependencies...
    call npm install >nul 2>&1
)

echo ✅ Frontend ready!
cd ..

echo.
echo ✨ Vether Forex is ready!
echo.
echo 📊 Start Backend: cd backend ^&^& venv\Scripts\activate ^&^& uvicorn app.main:app --reload
echo 🎨 Start Frontend: cd frontend ^&^& npm run dev
echo.
echo 🌐 Frontend: http://localhost:5173
echo 📚 API Docs: http://localhost:8000/docs
echo.
pause
