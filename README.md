# VaultSearch - Zero-Trust Document Workspace

A production-ready zero-trust document workspace with client-side encrypted search and capability-based sharing. Built with Next.js, Rust WASM, and Node.js.

## 🚀 Features

- **🔒 End-to-End Encryption**: Documents encrypted client-side, server never sees plaintext
- **🔍 Client-Side Search**: Boolean and semantic search run entirely in WASM
- **🔑 Capability-Based Sharing**: Cryptographically-signed sharing with fine-grained permissions
- **📊 Audit Logging**: Immutable, signed audit trails
- **🛡️ Zero Trust**: Server stores only ciphertext, all operations client-side
- **⚡ High Performance**: Rust WASM for sub-100ms search on 10k+ documents
- **🔐 Advanced Security**: AES-GCM-256, X25519, Ed25519, HKDF-SHA256

## 🏗️ Architecture

```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   Frontend      │    │   WASM Core     │    │   Backend API   │
│   (Next.js)     │◄──►│   (Rust)        │    │   (Node.js)     │
│                 │    │                 │    │                 │
│ • React UI      │    │ • Search Engine │    │ • Storage API   │
│ • Crypto Utils  │    │ • Tokenizer     │    │ • Auth Service  │
│ • WASM Bindings │    │ • Encryption    │    │ • Object Store  │
└─────────────────┘    └─────────────────┘    └─────────────────┘
```

## 🚀 Quick Start

### Prerequisites

- Node.js 18+
- Rust 1.75+
- Docker & Docker Compose
- Git

### Setup

```bash
# Clone the repository
git clone https://github.com/your-org/vaultsearch.git
cd vaultsearch

# Run the setup script
./scripts/setup.sh

# Start development servers
npm run dev
```

### Manual Setup

```bash
# Start infrastructure
docker-compose up -d

# Install dependencies
npm install
cd backend && npm install && cd ..
cd frontend && npm install && cd ..

# Setup database
cd backend
npx prisma migrate dev --name init
npx prisma db seed
cd ..

# Build WASM module
cd wasm_core
wasm-pack build --target web --out-dir ../frontend/public/wasm
cd ..

# Start services
npm run dev:frontend  # http://localhost:3000
npm run dev:backend   # http://localhost:3001
```

## 🎬 Demo

Run the interactive demo:

```bash
./scripts/demo.sh
```

**Demo Flow:**
1. **Authentication**: Zero-trust user registration
2. **Document Upload**: Client-side encryption and indexing
3. **Search**: WASM-powered search with instant results
4. **Sharing**: Capability-based document sharing
5. **Audit**: Cryptographic audit trail verification

## 📊 Performance

Run benchmarks:

```bash
./scripts/benchmark.sh
```

**Performance Targets:**
- Document upload: < 100ms
- Search query: < 50ms (10k documents)
- WASM operations: < 10ms
- Memory usage: < 50MB (1k documents)

## 🔧 Development

### Project Structure

```
vaultsearch/
├── frontend/           # Next.js React app
│   ├── src/
│   │   ├── components/ # React components
│   │   ├── hooks/      # Custom React hooks
│   │   ├── lib/        # Utilities and crypto
│   │   └── app/        # Next.js app router
│   └── tests/e2e/      # Playwright tests
├── backend/            # Node.js API server
│   ├── src/
│   │   ├── routes/     # API endpoints
│   │   ├── middleware/ # Express middleware
│   │   └── services/   # Business logic
│   └── prisma/         # Database schema
├── wasm_core/          # Rust WASM module
│   ├── src/
│   │   ├── lib.rs      # Main WASM bindings
│   │   ├── search.rs   # Search algorithms
│   │   ├── crypto.rs   # Encryption utilities
│   │   └── tokenizer.rs # Text processing
└── docs/               # Documentation
```

### Available Scripts

```bash
# Development
npm run dev              # Start all services
npm run dev:frontend     # Frontend only
npm run dev:backend      # Backend only

# Building
npm run build            # Build all
npm run build:wasm       # Build WASM module
npm run build:frontend   # Build frontend
npm run build:backend    # Build backend

# Testing
npm run test             # Run all tests
npm run test:e2e         # Run E2E tests
npm run test:e2e:ui      # Run E2E tests with UI

# Infrastructure
npm run docker:up        # Start Docker services
npm run docker:down      # Stop Docker services
npm run docker:logs      # View Docker logs
```

## 🔐 Security

### Encryption Stack

- **Content**: AES-GCM-256 authenticated encryption
- **Key Agreement**: X25519 ECDH for key exchange
- **Signatures**: Ed25519 for authentication and audit
- **Key Derivation**: HKDF-SHA256 for key derivation
- **Hashing**: SHA-256 for content hashes and Merkle roots

### Zero-Trust Principles

- Server never sees plaintext documents
- All search operations client-side
- Cryptographic verification of all operations
- Capability-based access control
- Immutable audit trails

### Threat Model

See [docs/THREAT_MODEL.md](docs/THREAT_MODEL.md) for comprehensive security analysis.

## 📚 Documentation

- [Design Document](docs/DESIGN_DOC.md) - Architecture and implementation details
- [Threat Model](docs/THREAT_MODEL.md) - Security analysis and threat mitigation
- [API Reference](docs/API.md) - REST API documentation
- [WASM API](docs/WASM_API.md) - WebAssembly module reference

## 🧪 Testing

### Test Coverage

- **Unit Tests**: Crypto utilities, search algorithms, WASM functions
- **Integration Tests**: API endpoints, database operations
- **E2E Tests**: Complete user workflows with Playwright
- **Security Tests**: Cryptographic verification, access control

### Running Tests

```bash
# All tests
npm run test

# Frontend tests
cd frontend && npm test

# Backend tests
cd backend && npm test

# E2E tests
cd frontend && npm run test:e2e

# Security tests
npm run test:security
```

## 🚀 Deployment

### Production Deployment

```bash
# Build for production
npm run build

# Deploy to Vercel (Frontend)
vercel --prod

# Deploy to Railway (Backend)
railway deploy

# Deploy to Docker
docker-compose -f docker-compose.prod.yml up -d
```

### Environment Variables

```bash
# Backend
DATABASE_URL=postgresql://...
REDIS_URL=redis://...
MINIO_ENDPOINT=...
JWT_SECRET=...
NODE_ENV=production

# Frontend
NEXT_PUBLIC_API_URL=https://api.vaultsearch.app
NEXT_PUBLIC_WS_URL=wss://api.vaultsearch.app
```

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

### Development Guidelines

- Follow TypeScript best practices
- Write comprehensive tests
- Update documentation
- Follow security best practices
- Use conventional commits

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🙏 Acknowledgments

- [Rust WebAssembly](https://rustwasm.github.io/) for WASM tooling
- [Next.js](https://nextjs.org/) for the React framework
- [Prisma](https://prisma.io/) for database management
- [Playwright](https://playwright.dev/) for E2E testing
- [MinIO](https://min.io/) for S3-compatible storage

## 📞 Support

- 📧 Email: support@vaultsearch.app
- 💬 Discord: [Join our community](https://discord.gg/vaultsearch)
- 📖 Docs: [docs.vaultsearch.app](https://docs.vaultsearch.app)
- 🐛 Issues: [GitHub Issues](https://github.com/your-org/vaultsearch/issues)

---

**Built with ❤️ for privacy and security**