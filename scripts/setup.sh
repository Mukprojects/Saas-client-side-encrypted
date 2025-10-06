#!/bin/bash

# VaultSearch Setup Script
echo "🚀 Setting up VaultSearch..."

# Check if Docker is running
if ! docker info > /dev/null 2>&1; then
    echo "❌ Docker is not running. Please start Docker and try again."
    exit 1
fi

# Check if Node.js is installed
if ! command -v node &> /dev/null; then
    echo "❌ Node.js is not installed. Please install Node.js 18+ and try again."
    exit 1
fi

# Check if Rust is installed
if ! command -v cargo &> /dev/null; then
    echo "❌ Rust is not installed. Please install Rust and try again."
    exit 1
fi

# Check if wasm-pack is installed
if ! command -v wasm-pack &> /dev/null; then
    echo "📦 Installing wasm-pack..."
    curl https://rustwasm.github.io/wasm-pack/installer/init.sh -sSf | sh
fi

echo "🐳 Starting infrastructure services..."
docker-compose up -d

echo "⏳ Waiting for services to be ready..."
sleep 10

echo "📦 Installing dependencies..."
npm install
cd backend && npm install && cd ..
cd frontend && npm install && cd ..

echo "🔧 Setting up database..."
cd backend
npx prisma generate
npx prisma migrate dev --name init
npx prisma db seed
cd ..

echo "🦀 Building WASM module..."
cd wasm_core
wasm-pack build --target web --out-dir ../frontend/public/wasm
cd ..

echo "🏗️ Building frontend..."
cd frontend
npm run build
cd ..

echo "✅ Setup complete!"
echo ""
echo "To start the development servers:"
echo "  npm run dev"
echo ""
echo "To start individual services:"
echo "  npm run dev:frontend  # Frontend on http://localhost:3000"
echo "  npm run dev:backend   # Backend on http://localhost:3001"
echo ""
echo "Infrastructure services:"
echo "  PostgreSQL: localhost:5432"
echo "  MinIO: http://localhost:9000 (minioadmin/minioadmin123)"
echo "  Redis: localhost:6379"
echo ""
echo "Happy coding! 🎉"