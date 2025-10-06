'use client'

import { DocumentTextIcon, ShareIcon, EyeIcon } from '@heroicons/react/24/outline'

interface Document {
  docId: string
  title: string
  size: number
  createdAt: string
  owner: string
}

interface DocumentListProps {
  documents: Document[]
  onShare: (docId: string) => void
  onView?: (docId: string) => void
}

export function DocumentList({ documents, onShare, onView }: DocumentListProps) {
  if (documents.length === 0) {
    return (
      <div className="text-center py-12">
        <DocumentTextIcon className="mx-auto h-12 w-12 text-gray-400" />
        <h3 className="mt-2 text-sm font-medium text-gray-900">No documents</h3>
        <p className="mt-1 text-sm text-gray-500">
          Get started by uploading your first document.
        </p>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      {documents.map((doc) => (
        <div key={doc.docId} className="card hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <DocumentTextIcon className="h-8 w-8 text-gray-400" />
              <div>
                <h3 className="text-lg font-medium text-gray-900">
                  {doc.title}
                </h3>
                <div className="flex items-center space-x-4 text-sm text-gray-500">
                  <span>Size: {doc.size.toLocaleString()} bytes</span>
                  <span>Created: {new Date(doc.createdAt).toLocaleDateString()}</span>
                </div>
              </div>
            </div>
            
            <div className="flex space-x-2">
              {onView && (
                <button
                  onClick={() => onView(doc.docId)}
                  className="btn btn-secondary flex items-center"
                >
                  <EyeIcon className="h-4 w-4 mr-1" />
                  View
                </button>
              )}
              <button
                onClick={() => onShare(doc.docId)}
                className="btn btn-primary flex items-center"
              >
                <ShareIcon className="h-4 w-4 mr-1" />
                Share
              </button>
            </div>
          </div>
        </div>
      ))}
    </div>
  )
}