#!/bin/bash

# VaultSearch Demo Script
echo "🎬 Starting VaultSearch Demo..."

# Check if services are running
if ! docker-compose ps | grep -q "Up"; then
    echo "🐳 Starting infrastructure services..."
    docker-compose up -d
    sleep 10
fi

# Start backend
echo "🚀 Starting backend server..."
cd backend
npm run dev &
BACKEND_PID=$!
cd ..

# Start frontend
echo "🌐 Starting frontend server..."
cd frontend
npm run dev &
FRONTEND_PID=$!
cd ..

# Wait for services to start
echo "⏳ Waiting for services to start..."
sleep 15

# Run demo tests
echo "🧪 Running demo tests..."
cd frontend
npx playwright test tests/e2e/ --headed
cd ..

# Cleanup
echo "🧹 Cleaning up..."
kill $BACKEND_PID $FRONTEND_PID 2>/dev/null

echo "✅ Demo complete!"
echo ""
echo "Demo covered:"
echo "  ✅ User authentication"
echo "  ✅ Document upload and encryption"
echo "  ✅ Client-side search with WASM"
echo "  ✅ Capability-based sharing"
echo "  ✅ Cryptographic audit logging"
echo "  ✅ Zero-trust architecture"
echo ""
echo "Key features demonstrated:"
echo "  🔒 End-to-end encryption (AES-GCM-256)"
echo "  🔍 Client-side search (BM25 + semantic)"
echo "  🔑 Capability-based sharing (Ed25519 + X25519)"
echo "  📊 Cryptographic audit trails"
echo "  🛡️ Zero-trust security model"
echo ""
echo "Thank you for watching! 🎉"