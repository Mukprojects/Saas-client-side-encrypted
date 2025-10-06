# VaultSearch Design Document

## Overview

VaultSearch is a zero-trust document workspace that provides end-to-end encrypted document storage with client-side search capabilities. The system ensures that the server never has access to plaintext documents or search queries, maintaining complete privacy and security.

## Architecture

### High-Level Architecture

```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   Frontend      │    │   WASM Core     │    │   Backend API   │
│   (Next.js)     │◄──►│   (Rust)        │    │   (Node.js)     │
│                 │    │                 │    │                 │
│ • React UI      │    │ • Search Engine │    │ • Storage API   │
│ • Crypto Utils  │    │ • Tokenizer     │    │ • Auth Service  │
│ • WASM Bindings │    │ • Encryption    │    │ • Object Store  │
└─────────────────┘    └─────────────────┘    └─────────────────┘
         │                       │                       │
         │                       │                       │
         ▼                       ▼                       ▼
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   Browser       │    │   IndexedDB     │    │   PostgreSQL    │
│   Storage       │    │   (Keys)        │    │   (Metadata)    │
└─────────────────┘    └─────────────────┘    └─────────────────┘
                                                       │
                                                       ▼
                                              ┌─────────────────┐
                                              │   MinIO/S3      │
                                              │   (Ciphertext)  │
                                              └─────────────────┘
```

### Core Components

1. **Frontend (Next.js)**
   - React-based user interface
   - Client-side encryption/decryption
   - WASM module integration
   - Document management and search UI

2. **WASM Core (Rust)**
   - High-performance search engine
   - Text tokenization and normalization
   - BM25 and semantic search algorithms
   - AES-GCM encryption/decryption

3. **Backend API (Node.js)**
   - Untrusted storage layer
   - Authentication and authorization
   - Object storage management
   - Audit logging

## Security Model

### Encryption

- **Content Encryption**: AES-GCM-256 for document content
- **Key Agreement**: X25519 ECDH for key exchange
- **Signatures**: Ed25519 for authentication and audit trails
- **Key Derivation**: HKDF-SHA256 for key derivation

### Key Management

1. **User Keys**: Each user has Ed25519 (signing) and X25519 (key agreement) key pairs
2. **Content Encryption Keys (CEK)**: Random 256-bit keys for each document
3. **Key Wrapping**: CEKs are encrypted for each authorized user using ECDH
4. **Key Storage**: Private keys stored encrypted in browser IndexedDB

### Zero-Trust Principles

- Server never sees plaintext documents
- All search operations happen client-side
- Server only stores encrypted blobs and metadata
- Cryptographic verification of all operations

## Data Flow

### Document Upload

1. Client generates random CEK (256-bit)
2. Document encrypted with AES-GCM using CEK
3. Document tokenized and indexed client-side
4. Index shards encrypted and uploaded
5. CEK wrapped for owner using ECDH
6. Encrypted metadata and references stored server-side

### Search Process

1. User enters search query
2. Client fetches encrypted index shards from server
3. WASM module decrypts shards client-side
4. Search performed locally using BM25 + semantic similarity
5. Results ranked and returned to UI
6. Server never sees search query or results

### Sharing

1. Owner creates capability token with permissions
2. CEK wrapped for recipient using ECDH
3. Capability signed with owner's Ed25519 key
4. Recipient validates signature and unwraps CEK
5. Recipient can decrypt and search document

## Data Structures

### Document Record (Server)

```json
{
  "docId": "uuid",
  "owner": "user_public_key",
  "ciphertextRef": "object_id",
  "metadataRef": "object_id",
  "indexShards": ["shard_0", "shard_1"],
  "createdAt": "ISO8601"
}
```

### Index Shard

```json
{
  "shardId": 0,
  "objectRef": "encrypted_shard_id",
  "size": 1024,
  "terms": {
    "term1": [{"docId": "doc1", "freq": 3}],
    "term2": [{"docId": "doc1", "freq": 1}]
  },
  "embeddings": {
    "doc1": [0.1, 0.2, ...]
  }
}
```

### Capability Token

```json
{
  "capabilityId": "cap_uuid",
  "docId": "doc_uuid",
  "permissions": ["read", "comment"],
  "expiresAt": "ISO8601",
  "wrappedCEK": "encrypted_cek",
  "signature": "ed25519_signature"
}
```

## Search Algorithms

### Boolean Search (BM25)

- Term frequency-inverse document frequency scoring
- Handles exact phrase matching
- Supports boolean operators (AND, OR, NOT)
- Configurable parameters (k1=1.2, b=0.75)

### Semantic Search

- Cosine similarity between query and document embeddings
- 384-dimensional embeddings (configurable)
- Hybrid ranking combining BM25 and semantic scores
- Support for synonym and context matching

### Hybrid Search

- Combines boolean and semantic search results
- Weighted scoring based on query type
- Configurable search modes per query
- Result deduplication and merging

## Performance Considerations

### Index Sharding

- Documents partitioned into shards by term hash ranges
- Shard size: 64KB-1MB for bandwidth efficiency
- Client only downloads relevant shards
- Parallel shard processing

### Compression

- Brotli compression for index shards
- ~70% size reduction typical
- Decompression handled in WASM for speed

### Caching

- Client-side shard caching
- IndexedDB for persistent storage
- LRU eviction policy
- Background prefetching

## Privacy Mitigations

### Access Pattern Leakage

- **Shard Padding**: Uniform shard sizes
- **Prefetching**: Download multiple shards per query
- **Batching**: Queue multiple queries
- **ORAM/PIR**: Optional oblivious access (future)

### Audit Logging

- All operations cryptographically signed
- Immutable append-only log
- Client-side verification
- Merkle tree for integrity

## API Design

### Authentication

```
POST /api/auth/register
POST /api/auth/login
GET  /api/auth/me
```

### Documents

```
POST   /api/documents
GET    /api/documents
GET    /api/documents/:id
DELETE /api/documents/:id
```

### Search

```
POST /api/search
GET  /api/search/suggestions
```

### Sharing

```
POST   /api/share/capabilities
GET    /api/share/capabilities/:docId
DELETE /api/share/capabilities/:capabilityId
```

### Objects

```
PUT    /api/objects/:objectId
GET    /api/objects/:objectId
DELETE /api/objects/:objectId
```

## Deployment

### Development

```bash
# Start infrastructure
docker-compose up -d

# Start backend
cd backend && npm run dev

# Start frontend
cd frontend && npm run dev

# Build WASM
cd wasm_core && wasm-pack build --target web
```

### Production

- Frontend: Vercel/Netlify
- Backend: Railway/Render
- Database: PostgreSQL (managed)
- Storage: MinIO/S3
- CDN: CloudFlare

## Security Considerations

### Threat Model

1. **Server Compromise**: Server cannot decrypt documents
2. **Network Interception**: All traffic encrypted
3. **Client Compromise**: Keys protected by passphrase
4. **Side-Channel Attacks**: Mitigated by padding and batching

### Best Practices

- Regular key rotation
- Secure key storage
- Audit log monitoring
- Access pattern obfuscation
- Cryptographic verification

## Future Enhancements

### Advanced Features

- **ORAM/PIR**: Oblivious access patterns
- **Differential Privacy**: Query privacy
- **P2P Sharing**: Decentralized distribution
- **Hardware Attestation**: TPM integration

### Performance

- **Quantized Embeddings**: Product quantization
- **Edge Caching**: CDN integration
- **Streaming Search**: Real-time results
- **GPU Acceleration**: WebGL compute

## Conclusion

VaultSearch provides a secure, performant, and privacy-preserving document workspace that maintains zero-trust principles while delivering excellent user experience. The client-side search architecture ensures that sensitive data never leaves the user's control, while the cryptographic design provides strong security guarantees.