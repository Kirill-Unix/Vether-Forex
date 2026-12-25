#!/bin/bash

echo "🚀 Starting Vether Forex..."
echo ""

# Check Docker
if ! command -v docker &> /dev/null; then
    echo "❌ Docker is not installed. Please install Docker first."
    exit 1
fi

# Start PostgreSQL
echo "📦 Starting PostgreSQL..."
docker-compose up -d
sleep 3

# Setup Backend
echo ""
echo "🔧 Setting up Backend..."
cd backend

if [ ! -d "venv" ]; then
    echo "Creating virtual environment..."
    python3 -m venv venv
fi

source venv/bin/activate
pip install -r requirements.txt > /dev/null 2>&1

echo "✅ Backend ready!"
cd ..

# Setup Frontend
echo ""
echo "🎨 Setting up Frontend..."
cd frontend

if [ ! -d "node_modules" ]; then
    echo "Installing dependencies..."
    npm install > /dev/null 2>&1
fi

echo "✅ Frontend ready!"
cd ..

echo ""
echo "✨ Vether Forex is ready!"
echo ""
echo "📊 Start Backend: cd backend && source venv/bin/activate && uvicorn app.main:app --reload"
echo "🎨 Start Frontend: cd frontend && npm run dev"
echo ""
echo "🌐 Frontend: http://localhost:5173"
echo "📚 API Docs: http://localhost:8000/docs"
echo ""
