#!/bin/bash

# VaultSearch Benchmark Script
echo "📊 Running VaultSearch Benchmarks..."

# Create benchmark data
echo "📝 Creating benchmark dataset..."
mkdir -p benchmark/data
cd benchmark/data

# Generate test documents
for i in {1..1000}; do
    cat > "document_$i.txt" << EOF
Document $i - Technical Specification

This document contains detailed technical specifications for project $i.
It includes architecture decisions, implementation details, and performance considerations.

Key Features:
- Feature A: Advanced encryption algorithms
- Feature B: High-performance search capabilities
- Feature C: Zero-trust security model
- Feature D: Client-side processing

Technical Details:
The system implements AES-GCM-256 encryption for data at rest and in transit.
Search operations are performed client-side using WebAssembly for optimal performance.
The zero-trust architecture ensures that the server never has access to plaintext data.

Performance Metrics:
- Encryption: < 10ms per document
- Search: < 100ms for 10k documents
- Memory usage: < 50MB for 1k documents
- Network: Minimal data transfer

Security Considerations:
- End-to-end encryption
- Cryptographic signatures
- Audit logging
- Access pattern obfuscation

This document demonstrates the capabilities of VaultSearch in handling
large-scale document management with strong security guarantees.
EOF
done

cd ../..

echo "🦀 Building WASM module for benchmarking..."
cd wasm_core
wasm-pack build --target web --out-dir ../frontend/public/wasm --release
cd ..

echo "🏗️ Building frontend for benchmarking..."
cd frontend
npm run build
cd ..

echo "🚀 Starting services for benchmarking..."
docker-compose up -d
cd backend && npm run dev &
BACKEND_PID=$!
cd ..
cd frontend && npm run dev &
FRONTEND_PID=$!
cd ..

# Wait for services
sleep 15

echo "📈 Running performance benchmarks..."

# Create benchmark script
cat > benchmark/run_benchmarks.js << 'EOF'
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

async function runBenchmarks() {
    const browser = await chromium.launch();
    const page = await browser.newPage();
    
    const results = {
        timestamp: new Date().toISOString(),
        tests: []
    };
    
    // Test 1: Document Upload Performance
    console.log('Testing document upload performance...');
    const uploadStart = Date.now();
    
    await page.goto('http://localhost:3000');
    await page.click('text=Get Started');
    await page.click('text=Upload Document');
    
    // Simulate file upload
    const testFile = path.join(__dirname, 'data', 'document_1.txt');
    const fileContent = fs.readFileSync(testFile, 'utf8');
    
    await page.setInputFiles('input[type="file"]', {
        name: 'test-document.txt',
        mimeType: 'text/plain',
        buffer: Buffer.from(fileContent)
    });
    
    await page.click('text=Upload & Encrypt');
    await page.waitForSelector('text=Document uploaded and encrypted successfully!');
    
    const uploadTime = Date.now() - uploadStart;
    results.tests.push({
        name: 'Document Upload',
        duration: uploadTime,
        unit: 'ms'
    });
    
    // Test 2: Search Performance
    console.log('Testing search performance...');
    const searchStart = Date.now();
    
    await page.fill('input[placeholder="Search your encrypted documents..."]', 'encryption');
    await page.press('input[placeholder="Search your encrypted documents..."]', 'Enter');
    
    await page.waitForSelector('text=Search Results');
    const searchTime = Date.now() - searchStart;
    
    results.tests.push({
        name: 'Search Query',
        duration: searchTime,
        unit: 'ms'
    });
    
    // Test 3: WASM Module Performance
    console.log('Testing WASM module performance...');
    
    const wasmStart = Date.now();
    await page.evaluate(async () => {
        // Load WASM module
        const wasmModule = await import('/wasm/vaultsearch_wasm.js');
        const wasm = new wasmModule.VaultSearch();
        
        // Test tokenization
        const tokens = wasm.tokenize('This is a test document for performance testing');
        
        // Test search
        const results = wasm.search('test document', {});
        
        return { tokens: tokens.length, results: results.length };
    });
    
    const wasmTime = Date.now() - wasmStart;
    results.tests.push({
        name: 'WASM Operations',
        duration: wasmTime,
        unit: 'ms'
    });
    
    // Test 4: Memory Usage
    console.log('Testing memory usage...');
    const memoryInfo = await page.evaluate(() => {
        if (performance.memory) {
            return {
                used: performance.memory.usedJSHeapSize,
                total: performance.memory.totalJSHeapSize,
                limit: performance.memory.jsHeapSizeLimit
            };
        }
        return null;
    });
    
    if (memoryInfo) {
        results.tests.push({
            name: 'Memory Usage',
            used: memoryInfo.used,
            total: memoryInfo.total,
            limit: memoryInfo.limit,
            unit: 'bytes'
        });
    }
    
    await browser.close();
    
    // Save results
    fs.writeFileSync(
        path.join(__dirname, 'benchmark_results.json'),
        JSON.stringify(results, null, 2)
    );
    
    console.log('Benchmark results saved to benchmark/benchmark_results.json');
    console.log('\nResults:');
    results.tests.forEach(test => {
        console.log(`  ${test.name}: ${test.duration || test.used} ${test.unit}`);
    });
}

runBenchmarks().catch(console.error);
EOF

# Run benchmarks
cd benchmark
npm init -y
npm install playwright
node run_benchmarks.js
cd ..

# Cleanup
echo "🧹 Cleaning up..."
kill $BACKEND_PID $FRONTEND_PID 2>/dev/null
docker-compose down

echo "✅ Benchmark complete!"
echo "Results saved to benchmark/benchmark_results.json"