'use client'

import { useState, useEffect } from 'react'
import { XMarkIcon, LinkIcon, ClockIcon, ShieldCheckIcon } from '@heroicons/react/24/outline'
import toast from 'react-hot-toast'

interface ShareModalProps {
  docId: string
  onClose: () => void
}

interface Capability {
  capabilityId: string
  docId: string
  permissions: string[]
  expiresAt: string
  createdAt: string
}

export function ShareModal({ docId, onClose }: ShareModalProps) {
  const [capabilities, setCapabilities] = useState<Capability[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isCreating, setIsCreating] = useState(false)
  const [newCapability, setNewCapability] = useState({
    permissions: ['read'] as string[],
    expiresIn: '7' as string,
    recipientEmail: ''
  })

  useEffect(() => {
    loadCapabilities()
  }, [docId])

  const loadCapabilities = async () => {
    try {
      setIsLoading(true)
      // TODO: Implement API call to fetch capabilities
      setCapabilities([])
    } catch (error) {
      console.error('Failed to load capabilities:', error)
      toast.error('Failed to load sharing settings')
    } finally {
      setIsLoading(false)
    }
  }

  const createCapability = async () => {
    try {
      setIsCreating(true)
      // TODO: Implement API call to create capability
      const capability: Capability = {
        capabilityId: `cap_${Date.now()}`,
        docId,
        permissions: newCapability.permissions,
        expiresAt: new Date(Date.now() + parseInt(newCapability.expiresIn) * 24 * 60 * 60 * 1000).toISOString(),
        createdAt: new Date().toISOString()
      }
      
      setCapabilities([...capabilities, capability])
      setNewCapability({
        permissions: ['read'],
        expiresIn: '7',
        recipientEmail: ''
      })
      
      toast.success('Share link created successfully!')
    } catch (error) {
      console.error('Failed to create capability:', error)
      toast.error('Failed to create share link')
    } finally {
      setIsCreating(false)
    }
  }

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text)
    toast.success('Copied to clipboard!')
  }

  const revokeCapability = async (capabilityId: string) => {
    try {
      // TODO: Implement API call to revoke capability
      setCapabilities(capabilities.filter(c => c.capabilityId !== capabilityId))
      toast.success('Share link revoked')
    } catch (error) {
      console.error('Failed to revoke capability:', error)
      toast.error('Failed to revoke share link')
    }
  }

  const formatExpiry = (expiresAt: string) => {
    const date = new Date(expiresAt)
    const now = new Date()
    const diffDays = Math.ceil((date.getTime() - now.getTime()) / (1000 * 60 * 60 * 24))
    
    if (diffDays <= 0) return 'Expired'
    if (diffDays === 1) return 'Expires tomorrow'
    return `Expires in ${diffDays} days`
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full max-h-[90vh] overflow-hidden">
        <div className="flex items-center justify-between p-6 border-b border-gray-200">
          <h3 className="text-lg font-medium text-gray-900">
            Share Document
          </h3>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600"
          >
            <XMarkIcon className="h-6 w-6" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto max-h-[calc(90vh-120px)]">
          {/* Security Notice */}
          <div className="mb-6 p-4 bg-blue-50 border border-blue-200 rounded-lg">
            <div className="flex items-start">
              <ShieldCheckIcon className="h-5 w-5 text-blue-600 mt-0.5 mr-3" />
              <div>
                <h4 className="text-sm font-medium text-blue-900">
                  Zero-Trust Sharing
                </h4>
                <p className="mt-1 text-sm text-blue-700">
                  Share links use cryptographic capabilities. Recipients can only access documents
                  with valid, unexpired tokens. The server never sees document contents.
                </p>
              </div>
            </div>
          </div>

          {/* Create New Share */}
          <div className="mb-6">
            <h4 className="text-sm font-medium text-gray-900 mb-4">
              Create Share Link
            </h4>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Recipient Email (Optional)
                </label>
                <input
                  type="email"
                  value={newCapability.recipientEmail}
                  onChange={(e) => setNewCapability({...newCapability, recipientEmail: e.target.value})}
                  className="input"
                  placeholder="user@example.com"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Permissions
                </label>
                <div className="space-y-2">
                  {[
                    { value: 'read', label: 'Read only' },
                    { value: 'comment', label: 'Read + Comment' },
                    { value: 'edit', label: 'Read + Edit' }
                  ].map((perm) => (
                    <label key={perm.value} className="flex items-center">
                      <input
                        type="radio"
                        name="permissions"
                        value={perm.value}
                        checked={newCapability.permissions.includes(perm.value)}
                        onChange={(e) => {
                          if (e.target.checked) {
                            setNewCapability({
                              ...newCapability,
                              permissions: [perm.value]
                            })
                          }
                        }}
                        className="mr-2"
                      />
                      <span className="text-sm text-gray-700">{perm.label}</span>
                    </label>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Expires In
                </label>
                <select
                  value={newCapability.expiresIn}
                  onChange={(e) => setNewCapability({...newCapability, expiresIn: e.target.value})}
                  className="input"
                >
                  <option value="1">1 day</option>
                  <option value="7">7 days</option>
                  <option value="30">30 days</option>
                  <option value="90">90 days</option>
                  <option value="365">1 year</option>
                </select>
              </div>

              <button
                onClick={createCapability}
                disabled={isCreating}
                className="btn btn-primary w-full"
              >
                {isCreating ? 'Creating...' : 'Create Share Link'}
              </button>
            </div>
          </div>

          {/* Existing Shares */}
          <div>
            <h4 className="text-sm font-medium text-gray-900 mb-4">
              Active Share Links
            </h4>
            
            {isLoading ? (
              <div className="text-center py-4">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600 mx-auto"></div>
              </div>
            ) : capabilities.length === 0 ? (
              <div className="text-center py-8 text-gray-500">
                No active share links
              </div>
            ) : (
              <div className="space-y-3">
                {capabilities.map((cap) => (
                  <div key={cap.capabilityId} className="border border-gray-200 rounded-lg p-4">
                    <div className="flex items-center justify-between">
                      <div className="flex-1">
                        <div className="flex items-center space-x-2">
                          <LinkIcon className="h-4 w-4 text-gray-400" />
                          <span className="text-sm font-mono text-gray-600">
                            {cap.capabilityId}
                          </span>
                        </div>
                        <div className="mt-1 flex items-center space-x-4 text-sm text-gray-500">
                          <span>Permissions: {cap.permissions.join(', ')}</span>
                          <span className="flex items-center">
                            <ClockIcon className="h-4 w-4 mr-1" />
                            {formatExpiry(cap.expiresAt)}
                          </span>
                        </div>
                      </div>
                      
                      <div className="flex space-x-2">
                        <button
                          onClick={() => copyToClipboard(`https://vaultsearch.app/share/${cap.capabilityId}`)}
                          className="btn btn-secondary text-xs"
                        >
                          Copy Link
                        </button>
                        <button
                          onClick={() => revokeCapability(cap.capabilityId)}
                          className="btn btn-danger text-xs"
                        >
                          Revoke
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}