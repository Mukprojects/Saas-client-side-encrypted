import { CryptoUtils } from './crypto'
import { getPrivateKeys } from './auth'

export interface Document {
  docId: string
  title: string
  size: number
  createdAt: string
  owner: string
  encrypted: boolean
}

export interface DocumentMetadata {
  title: string
  size: number
  mimeType: string
  createdAt: string
}

export async function uploadDocument(file: File): Promise<Document> {
  try {
    // Generate document ID and CEK
    const docId = crypto.randomUUID()
    const cek = CryptoUtils.generateKey()
    
    // Read file content
    const fileBuffer = await file.arrayBuffer()
    const fileData = new Uint8Array(fileBuffer)

    // Encrypt document content
    const { ciphertext, iv, tag } = await CryptoUtils.encrypt(fileData, cek)

    // Create metadata
    const metadata: DocumentMetadata = {
      title: file.name,
      size: file.size,
      mimeType: file.type,
      createdAt: new Date().toISOString()
    }

    // Encrypt metadata
    const metadataJson = JSON.stringify(metadata)
    const metadataBytes = new TextEncoder().encode(metadataJson)
    const { ciphertext: encryptedMetadata, iv: metadataIv, tag: metadataTag } = 
      await CryptoUtils.encrypt(metadataBytes, cek)

    // Create document record
    const document: Document = {
      docId,
      title: file.name,
      size: file.size,
      createdAt: new Date().toISOString(),
      owner: 'current-user', // In real app, get from auth context
      encrypted: true
    }

    // Upload to server
    await uploadToServer(docId, {
      ciphertext,
      iv,
      tag,
      encryptedMetadata,
      metadataIv,
      metadataTag,
      cek: CryptoUtils.toBase64(cek)
    })

    // Index document for search
    await indexDocument(docId, fileData, cek)

    return document
  } catch (error) {
    console.error('Upload failed:', error)
    throw new Error('Failed to upload document')
  }
}

export async function getDocuments(): Promise<Document[]> {
  try {
    // In a real implementation, this would fetch from the API
    // For demo purposes, return mock data
    return [
      {
        docId: 'doc-1',
        title: 'Sample Document.pdf',
        size: 1024000,
        createdAt: new Date().toISOString(),
        owner: 'current-user',
        encrypted: true
      },
      {
        docId: 'doc-2',
        title: 'Technical Specification.docx',
        size: 2048000,
        createdAt: new Date(Date.now() - 86400000).toISOString(),
        owner: 'current-user',
        encrypted: true
      }
    ]
  } catch (error) {
    console.error('Failed to load documents:', error)
    throw new Error('Failed to load documents')
  }
}

export async function downloadDocument(docId: string): Promise<Uint8Array> {
  try {
    // Fetch encrypted document from server
    const encryptedData = await fetchFromServer(docId)
    
    // Get CEK for this document
    const cek = await getCEKForDocument(docId)
    
    // Decrypt document
    const decryptedData = await CryptoUtils.decrypt(
      encryptedData.ciphertext,
      cek,
      encryptedData.iv,
      encryptedData.tag
    )

    return decryptedData
  } catch (error) {
    console.error('Download failed:', error)
    throw new Error('Failed to download document')
  }
}

async function uploadToServer(docId: string, data: any): Promise<void> {
  // In a real implementation, this would upload to the backend API
  console.log('Uploading document:', docId, data)
  
  // Simulate API call
  await new Promise(resolve => setTimeout(resolve, 1000))
}

async function fetchFromServer(docId: string): Promise<any> {
  // In a real implementation, this would fetch from the backend API
  console.log('Fetching document:', docId)
  
  // Simulate API call
  await new Promise(resolve => setTimeout(resolve, 500))
  
  // Return mock encrypted data
  return {
    ciphertext: new Uint8Array(100),
    iv: new Uint8Array(12),
    tag: new Uint8Array(16)
  }
}

async function getCEKForDocument(docId: string): Promise<Uint8Array> {
  // In a real implementation, this would fetch the wrapped CEK and unwrap it
  // For demo purposes, return a mock key
  return CryptoUtils.generateKey()
}

async function indexDocument(docId: string, content: Uint8Array, cek: Uint8Array): Promise<void> {
  try {
    // Convert content to text (in real app, handle different file types)
    const text = new TextDecoder().decode(content)
    
    // Tokenize and create index
    const tokens = tokenize(text)
    const index = createInvertedIndex(tokens, docId)
    
    // Create embeddings (simplified)
    const embeddings = await createEmbeddings(text)
    
    // Encrypt index shards
    const indexShards = await createIndexShards(index, embeddings, cek)
    
    // Upload index shards
    await uploadIndexShards(docId, indexShards)
    
    console.log('Document indexed successfully:', docId)
  } catch (error) {
    console.error('Indexing failed:', error)
    throw new Error('Failed to index document')
  }
}

function tokenize(text: string): string[] {
  // Simple tokenization - in real app, use proper tokenizer
  return text
    .toLowerCase()
    .replace(/[^\w\s]/g, ' ')
    .split(/\s+/)
    .filter(token => token.length > 2)
}

function createInvertedIndex(tokens: string[], docId: string): Map<string, number[]> {
  const index = new Map<string, number[]>()
  
  tokens.forEach((token, position) => {
    if (!index.has(token)) {
      index.set(token, [])
    }
    index.get(token)!.push(position)
  })
  
  return index
}

async function createEmbeddings(text: string): Promise<number[]> {
  // Simplified embedding - in real app, use proper embedding model
  const words = text.split(/\s+/)
  const embedding = new Array(384).fill(0) // 384-dimensional embedding
  
  words.forEach(word => {
    const hash = word.split('').reduce((a, b) => {
      a = ((a << 5) - a) + b.charCodeAt(0)
      return a & a
    }, 0)
    
    const index = Math.abs(hash) % 384
    embedding[index] += 1
  })
  
  // Normalize
  const magnitude = Math.sqrt(embedding.reduce((sum, val) => sum + val * val, 0))
  return embedding.map(val => val / magnitude)
}

async function createIndexShards(
  index: Map<string, number[]>,
  embeddings: number[],
  cek: Uint8Array
): Promise<Uint8Array[]> {
  // Create index shards and encrypt them
  const shards: Uint8Array[] = []
  
  // For demo, create a single shard
  const shardData = {
    index: Object.fromEntries(index),
    embeddings
  }
  
  const shardBytes = new TextEncoder().encode(JSON.stringify(shardData))
  const { ciphertext } = await CryptoUtils.encrypt(shardBytes, cek)
  
  shards.push(ciphertext)
  
  return shards
}

async function uploadIndexShards(docId: string, shards: Uint8Array[]): Promise<void> {
  // In a real implementation, upload shards to server
  console.log('Uploading index shards for document:', docId, shards.length)
}