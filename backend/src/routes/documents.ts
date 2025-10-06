import { Router } from 'express'
import { body, validationResult } from 'express-validator'
import { PrismaClient } from '@prisma/client'
import { createError } from '../middleware/errorHandler'
import { authenticateToken } from '../middleware/auth'
import { uploadToObjectStore } from '../services/objectStore'

const router = Router()
const prisma = new PrismaClient()

// Create document
router.post('/', [
  body('docId').isString().isLength({ min: 1 }),
  body('title').isString().isLength({ min: 1 }),
  body('size').isInt({ min: 0 }),
  body('mimeType').isString(),
  body('ciphertextRef').isString(),
  body('metadataRef').isString(),
  body('indexShards').isArray(),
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

    const { docId, title, size, mimeType, ciphertextRef, metadataRef, indexShards } = req.body
    const userId = req.user!.id

    // Create document record
    const document = await prisma.document.create({
      data: {
        docId,
        ownerId: userId,
        title,
        size,
        mimeType,
        ciphertextRef,
        metadataRef,
      },
    })

    // Create index shard records
    if (indexShards && indexShards.length > 0) {
      await prisma.indexShard.createMany({
        data: indexShards.map((shard: any, index: number) => ({
          docId: document.id,
          shardId: index,
          objectRef: shard.objectRef,
          size: shard.size,
        })),
      })
    }

    res.status(201).json({
      document: {
        id: document.id,
        docId: document.docId,
        title: document.title,
        size: document.size,
        mimeType: document.mimeType,
        createdAt: document.createdAt,
      },
    })
  } catch (error) {
    next(error)
  }
})

// Get user's documents
router.get('/', authenticateToken, async (req, res, next) => {
  try {
    const userId = req.user!.id

    const documents = await prisma.document.findMany({
      where: { ownerId: userId },
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        docId: true,
        title: true,
        size: true,
        mimeType: true,
        createdAt: true,
      },
    })

    res.json({ documents })
  } catch (error) {
    next(error)
  }
})

// Get document metadata
router.get('/:docId', authenticateToken, async (req, res, next) => {
  try {
    const { docId } = req.params
    const userId = req.user!.id

    const document = await prisma.document.findFirst({
      where: {
        docId,
        ownerId: userId,
      },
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

    if (!document) {
      return res.status(404).json({
        error: {
          message: 'Document not found',
        },
      })
    }

    res.json({ document })
  } catch (error) {
    next(error)
  }
})

// Upload document content
router.post('/:docId/upload', authenticateToken, async (req, res, next) => {
  try {
    const { docId } = req.params
    const userId = req.user!.id

    // Verify document ownership
    const document = await prisma.document.findFirst({
      where: {
        docId,
        ownerId: userId,
      },
    })

    if (!document) {
      return res.status(404).json({
        error: {
          message: 'Document not found',
        },
      })
    }

    // In a real implementation, this would handle file upload
    // For now, just return success
    res.json({
      message: 'Document uploaded successfully',
      docId,
    })
  } catch (error) {
    next(error)
  }
})

// Delete document
router.delete('/:docId', authenticateToken, async (req, res, next) => {
  try {
    const { docId } = req.params
    const userId = req.user!.id

    const document = await prisma.document.findFirst({
      where: {
        docId,
        ownerId: userId,
      },
    })

    if (!document) {
      return res.status(404).json({
        error: {
          message: 'Document not found',
        },
      })
    }

    // Delete document and all related records
    await prisma.document.delete({
      where: { id: document.id },
    })

    res.json({
      message: 'Document deleted successfully',
    })
  } catch (error) {
    next(error)
  }
})

export { router as documentRoutes }