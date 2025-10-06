'use client'

import { useState, useCallback } from 'react'
import { uploadDocument as uploadDoc, getDocuments } from '@/lib/documents'
import toast from 'react-hot-toast'

interface Document {
  docId: string
  title: string
  size: number
  createdAt: string
  owner: string
  encrypted: boolean
}

export function useDocuments() {
  const [documents, setDocuments] = useState<Document[]>([])
  const [isLoading, setIsLoading] = useState(false)

  const refreshDocuments = useCallback(async () => {
    try {
      setIsLoading(true)
      const docs = await getDocuments()
      setDocuments(docs)
    } catch (error) {
      console.error('Failed to load documents:', error)
      toast.error('Failed to load documents')
    } finally {
      setIsLoading(false)
    }
  }, [])

  const uploadDocument = useCallback(async (file: File) => {
    try {
      setIsLoading(true)
      const newDoc = await uploadDoc(file)
      setDocuments(prev => [newDoc, ...prev])
      return newDoc
    } catch (error) {
      console.error('Upload failed:', error)
      throw error
    } finally {
      setIsLoading(false)
    }
  }, [])

  return {
    documents,
    isLoading,
    refreshDocuments,
    uploadDocument
  }
}