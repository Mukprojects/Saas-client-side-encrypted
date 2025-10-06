'use client'

import { useState, useEffect, useCallback } from 'react'
import { createUser, authenticateUser } from '@/lib/auth'
import toast from 'react-hot-toast'

interface User {
  id: string
  email: string
  publicKey: string
  createdAt: string
}

export function useAuth() {
  const [user, setUser] = useState<User | null>(null)
  const [isAuthenticated, setIsAuthenticated] = useState(false)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    // Check for existing session
    const checkAuth = async () => {
      try {
        const storedUser = localStorage.getItem('vaultsearch_user')
        if (storedUser) {
          const userData = JSON.parse(storedUser)
          setUser(userData)
          setIsAuthenticated(true)
        }
      } catch (error) {
        console.error('Auth check failed:', error)
        localStorage.removeItem('vaultsearch_user')
      } finally {
        setIsLoading(false)
      }
    }

    checkAuth()
  }, [])

  const login = useCallback(async () => {
    try {
      setIsLoading(true)
      
      // For demo purposes, create a new user
      // In production, this would be a proper auth flow
      const userData = await createUser('demo@vaultsearch.app')
      
      setUser(userData)
      setIsAuthenticated(true)
      localStorage.setItem('vaultsearch_user', JSON.stringify(userData))
      
      toast.success('Welcome to VaultSearch!')
    } catch (error) {
      console.error('Login failed:', error)
      toast.error('Failed to authenticate. Please try again.')
    } finally {
      setIsLoading(false)
    }
  }, [])

  const logout = useCallback(() => {
    setUser(null)
    setIsAuthenticated(false)
    localStorage.removeItem('vaultsearch_user')
    toast.success('Signed out successfully')
  }, [])

  return {
    user,
    isAuthenticated,
    isLoading,
    login,
    logout
  }
}