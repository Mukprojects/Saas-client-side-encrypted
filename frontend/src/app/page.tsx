'use client'

import { useState, useEffect } from 'react'
import { DocumentPlusIcon, MagnifyingGlassIcon, ShareIcon, ShieldCheckIcon } from '@heroicons/react/24/outline'
import { SearchBar } from '@/components/SearchBar'
import { DocumentList } from '@/components/DocumentList'
import { UploadModal } from '@/components/UploadModal'
import { ShareModal } from '@/components/ShareModal'
import { useAuth } from '@/hooks/useAuth'
import { useDocuments } from '@/hooks/useDocuments'
import { useSearch } from '@/hooks/useSearch'

export default function HomePage() {
  const { user, login, logout, isAuthenticated } = useAuth()
  const { documents, uploadDocument, refreshDocuments } = useDocuments()
  const { searchResults, search, isSearching } = useSearch()
  const [showUploadModal, setShowUploadModal] = useState(false)
  const [showShareModal, setShowShareModal] = useState(false)
  const [selectedDoc, setSelectedDoc] = useState<string | null>(null)

  useEffect(() => {
    if (isAuthenticated) {
      refreshDocuments()
    }
  }, [isAuthenticated, refreshDocuments])

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-gray-50 flex flex-col justify-center py-12 sm:px-6 lg:px-8">
        <div className="sm:mx-auto sm:w-full sm:max-w-md">
          <div className="flex justify-center">
            <ShieldCheckIcon className="h-12 w-12 text-primary-600" />
          </div>
          <h2 className="mt-6 text-center text-3xl font-bold text-gray-900">
            VaultSearch
          </h2>
          <p className="mt-2 text-center text-sm text-gray-600">
            Zero-trust document workspace with client-side encrypted search
          </p>
        </div>

        <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
          <div className="bg-white py-8 px-4 shadow sm:rounded-lg sm:px-10">
            <div className="space-y-6">
              <div>
                <h3 className="text-lg font-medium text-gray-900 mb-4">
                  Security Features
                </h3>
                <ul className="space-y-2 text-sm text-gray-600">
                  <li className="flex items-center">
                    <ShieldCheckIcon className="h-4 w-4 text-green-500 mr-2" />
                    End-to-end encryption (AES-GCM-256)
                  </li>
                  <li className="flex items-center">
                    <ShieldCheckIcon className="h-4 w-4 text-green-500 mr-2" />
                    Client-side search (WASM-powered)
                  </li>
                  <li className="flex items-center">
                    <ShieldCheckIcon className="h-4 w-4 text-green-500 mr-2" />
                    Capability-based sharing
                  </li>
                  <li className="flex items-center">
                    <ShieldCheckIcon className="h-4 w-4 text-green-500 mr-2" />
                    Cryptographic audit logs
                  </li>
                </ul>
              </div>
              
              <button
                onClick={login}
                className="w-full flex justify-center py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-primary-600 hover:bg-primary-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500"
              >
                Get Started
              </button>
            </div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center">
              <ShieldCheckIcon className="h-8 w-8 text-primary-600 mr-3" />
              <h1 className="text-xl font-semibold text-gray-900">VaultSearch</h1>
            </div>
            
            <div className="flex items-center space-x-4">
              <span className="text-sm text-gray-600">
                {user?.email || 'Anonymous'}
              </span>
              <button
                onClick={logout}
                className="text-sm text-gray-500 hover:text-gray-700"
              >
                Sign out
              </button>
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Search Section */}
        <div className="mb-8">
          <SearchBar onSearch={search} isSearching={isSearching} />
        </div>

        {/* Action Buttons */}
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-lg font-medium text-gray-900">
            {searchResults.length > 0 ? 'Search Results' : 'Your Documents'}
          </h2>
          
          <div className="flex space-x-3">
            <button
              onClick={() => setShowUploadModal(true)}
              className="btn btn-primary flex items-center"
            >
              <DocumentPlusIcon className="h-4 w-4 mr-2" />
              Upload Document
            </button>
          </div>
        </div>

        {/* Results */}
        {searchResults.length > 0 ? (
          <div className="space-y-4">
            {searchResults.map((result) => (
              <div key={result.docId} className="card hover:shadow-md transition-shadow">
                <div className="flex justify-between items-start">
                  <div className="flex-1">
                    <h3 className="text-lg font-medium text-gray-900 mb-2">
                      {result.title}
                    </h3>
                    <p className="snippet mb-3">
                      {result.snippet}
                    </p>
                    <div className="flex items-center space-x-4 text-sm text-gray-500">
                      <span className="score score-high">
                        Score: {result.score.toFixed(2)}
                      </span>
                      <span>Size: {result.size} bytes</span>
                      <span>Created: {new Date(result.createdAt).toLocaleDateString()}</span>
                    </div>
                  </div>
                  
                  <div className="flex space-x-2 ml-4">
                    <button
                      onClick={() => {
                        setSelectedDoc(result.docId)
                        setShowShareModal(true)
                      }}
                      className="btn btn-secondary flex items-center"
                    >
                      <ShareIcon className="h-4 w-4 mr-1" />
                      Share
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <DocumentList 
            documents={documents} 
            onShare={(docId) => {
              setSelectedDoc(docId)
              setShowShareModal(true)
            }}
          />
        )}

        {/* Modals */}
        {showUploadModal && (
          <UploadModal
            onClose={() => setShowUploadModal(false)}
            onUpload={uploadDocument}
          />
        )}
        
        {showShareModal && selectedDoc && (
          <ShareModal
            docId={selectedDoc}
            onClose={() => {
              setShowShareModal(false)
              setSelectedDoc(null)
            }}
          />
        )}
      </div>
    </div>
  )
}