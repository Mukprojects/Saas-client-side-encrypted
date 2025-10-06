'use client'

import { useState } from 'react'
import { MagnifyingGlassIcon } from '@heroicons/react/24/outline'

interface SearchBarProps {
  onSearch: (query: string) => void
  isSearching: boolean
}

export function SearchBar({ onSearch, isSearching }: SearchBarProps) {
  const [query, setQuery] = useState('')

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (query.trim()) {
      onSearch(query.trim())
    }
  }

  return (
    <div className="max-w-2xl mx-auto">
      <form onSubmit={handleSubmit} className="relative">
        <div className="relative">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
            <MagnifyingGlassIcon className="h-5 w-5 text-gray-400" />
          </div>
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search your encrypted documents..."
            className="input pl-10 pr-4 py-3 text-lg"
            disabled={isSearching}
          />
        </div>
        
        <div className="mt-2 flex justify-between items-center text-sm text-gray-500">
          <span>
            {isSearching ? 'Searching...' : 'Press Enter to search'}
          </span>
          <span>
            Client-side encrypted search powered by WASM
          </span>
        </div>
      </form>
    </div>
  )
}