'use client'

import { useState, useCallback } from 'react'
import { searchDocuments } from '@/lib/search'
import toast from 'react-hot-toast'

interface SearchResult {
  docId: string
  title: string
  snippet: string
  score: number
  size: number
  createdAt: string
  matchType: 'boolean' | 'semantic' | 'hybrid'
}

export function useSearch() {
  const [searchResults, setSearchResults] = useState<SearchResult[]>([])
  const [isSearching, setIsSearching] = useState(false)
  const [lastQuery, setLastQuery] = useState('')

  const search = useCallback(async (query: string) => {
    if (!query.trim()) {
      setSearchResults([])
      return
    }

    try {
      setIsSearching(true)
      setLastQuery(query)
      
      const results = await searchDocuments(query)
      setSearchResults(results)
      
      if (results.length === 0) {
        toast.info('No documents found matching your search')
      }
    } catch (error) {
      console.error('Search failed:', error)
      toast.error('Search failed. Please try again.')
      setSearchResults([])
    } finally {
      setIsSearching(false)
    }
  }, [])

  const clearSearch = useCallback(() => {
    setSearchResults([])
    setLastQuery('')
  }, [])

  return {
    searchResults,
    isSearching,
    lastQuery,
    search,
    clearSearch
  }
}