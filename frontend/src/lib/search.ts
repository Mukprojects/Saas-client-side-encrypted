import { CryptoUtils } from './crypto'

export interface SearchResult {
  docId: string
  title: string
  snippet: string
  score: number
  size: number
  createdAt: string
  matchType: 'boolean' | 'semantic' | 'hybrid'
}

export async function searchDocuments(query: string): Promise<SearchResult[]> {
  try {
    // In a real implementation, this would:
    // 1. Fetch relevant index shards from server
    // 2. Decrypt them client-side
    // 3. Perform search using WASM module
    // 4. Return ranked results
    
    // For demo purposes, return mock results
    const mockResults: SearchResult[] = [
      {
        docId: 'doc-1',
        title: 'Sample Document.pdf',
        snippet: `This document contains information about ${query} and related topics. It provides detailed analysis and examples.`,
        score: 0.95,
        size: 1024000,
        createdAt: new Date().toISOString(),
        matchType: 'hybrid'
      },
      {
        docId: 'doc-2',
        title: 'Technical Specification.docx',
        snippet: `The technical specification covers ${query} implementation details, architecture decisions, and performance considerations.`,
        score: 0.87,
        size: 2048000,
        createdAt: new Date(Date.now() - 86400000).toISOString(),
        matchType: 'semantic'
      }
    ]

    // Simulate search delay
    await new Promise(resolve => setTimeout(resolve, 300))

    return mockResults
  } catch (error) {
    console.error('Search failed:', error)
    throw new Error('Search failed')
  }
}

export async function searchWithWASM(query: string, shards: Uint8Array[]): Promise<SearchResult[]> {
  try {
    // This would use the WASM module for actual search
    // For now, return mock results
    console.log('WASM search for query:', query, 'with', shards.length, 'shards')
    
    return searchDocuments(query)
  } catch (error) {
    console.error('WASM search failed:', error)
    throw new Error('WASM search failed')
  }
}

// BM25 scoring function
export function calculateBM25Score(
  termFreq: number,
  docLength: number,
  avgDocLength: number,
  docFreq: number,
  totalDocs: number,
  k1: number = 1.2,
  b: number = 0.75
): number {
  const idf = Math.log((totalDocs - docFreq + 0.5) / (docFreq + 0.5))
  const tf = (termFreq * (k1 + 1)) / (termFreq + k1 * (1 - b + b * (docLength / avgDocLength)))
  return idf * tf
}

// Cosine similarity for embeddings
export function cosineSimilarity(a: number[], b: number[]): number {
  if (a.length !== b.length) return 0
  
  let dotProduct = 0
  let normA = 0
  let normB = 0
  
  for (let i = 0; i < a.length; i++) {
    dotProduct += a[i] * b[i]
    normA += a[i] * a[i]
    normB += b[i] * b[i]
  }
  
  if (normA === 0 || normB === 0) return 0
  
  return dotProduct / (Math.sqrt(normA) * Math.sqrt(normB))
}

// Tokenize query for boolean search
export function tokenizeQuery(query: string): string[] {
  return query
    .toLowerCase()
    .replace(/[^\w\s]/g, ' ')
    .split(/\s+/)
    .filter(token => token.length > 0)
}

// Extract snippet from document content
export function extractSnippet(content: string, query: string, maxLength: number = 200): string {
  const queryTerms = tokenizeQuery(query)
  const sentences = content.split(/[.!?]+/)
  
  // Find sentence with most query term matches
  let bestSentence = ''
  let bestScore = 0
  
  for (const sentence of sentences) {
    const lowerSentence = sentence.toLowerCase()
    let score = 0
    
    for (const term of queryTerms) {
      if (lowerSentence.includes(term)) {
        score++
      }
    }
    
    if (score > bestScore) {
      bestScore = score
      bestSentence = sentence.trim()
    }
  }
  
  // Truncate if too long
  if (bestSentence.length > maxLength) {
    bestSentence = bestSentence.substring(0, maxLength) + '...'
  }
  
  return bestSentence || content.substring(0, maxLength) + '...'
}