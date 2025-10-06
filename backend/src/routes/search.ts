import { Router } from 'express'
import { body, validationResult } from 'express-validator'
import { PrismaClient } from '@prisma/client'
import { createError } from '../middleware/errorHandler'
import { authenticateToken } from '../middleware/auth'

const router = Router()
const prisma = new PrismaClient()

// Search documents
router.post('/', [
  body('query').isString().isLength({ min: 1 }),
  body('filters').optional().isObject(),
], authenticateToken, async (req, res, next) => {
  try {
    const errors = validationResult(req)
    if (!errors.isEmpty()) {
      return res.status(400).json({
        error: {
          message: 'Validation failed',
          details: errors.array(),
        },
      })
    }

    const { query, filters = {} } = req.body
    const userId = req.user!.id

    // Get user's documents and their index shards
    const documents = await prisma.document.findMany({
      where: { ownerId: userId },
      include: {
        indexShards: {
          select: {
            shardId: true,
            objectRef: true,
            size: true,
          },
        },
      },
    })

    // In a real implementation, this would:
    // 1. Fetch the encrypted index shards from object store
    // 2. Decrypt them client-side
    // 3. Perform search using WASM module
    // 4. Return ranked results

    // For demo purposes, return mock search results
    const mockResults = documents.map(doc => ({
      docId: doc.docId,
      title: doc.title,
      snippet: `This document contains information about "${query}" and related topics.`,
      score: Math.random(),
      size: doc.size,
      createdAt: doc.createdAt,
      matchType: 'hybrid',
      indexShards: doc.indexShards,
    }))

    res.json({
      results: mockResults,
      query,
      totalResults: mockResults.length,
    })
  } catch (error) {
    next(error)
  }
})

// Get search suggestions
router.get('/suggestions', [
  body('query').isString().isLength({ min: 1 }),
], authenticateToken, async (req, res, next) => {
  try {
    const { query } = req.query
    const userId = req.user!.id

    if (!query || typeof query !== 'string') {
      return res.status(400).json({
        error: {
          message: 'Query parameter is required',
        },
      })
    }

    // In a real implementation, this would return search suggestions
    // based on the user's document corpus
    const suggestions = [
      `${query} implementation`,
      `${query} architecture`,
      `${query} best practices`,
      `${query} security`,
    ]

    res.json({
      suggestions,
      query,
    })
  } catch (error) {
    next(error)
  }
})

export { router as searchRoutes }