import { Router } from 'express'
import { body, validationResult } from 'express-validator'
import { PrismaClient } from '@prisma/client'
import { createError } from '../middleware/errorHandler'
import { authenticateToken } from '../middleware/auth'

const router = Router()
const prisma = new PrismaClient()

// Create audit entry
router.post('/:docId', [
  body('action').isString().isLength({ min: 1 }),
  body('details').isString(),
  body('signature').isString().isLength({ min: 1 }),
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

    const { docId } = req.params
    const { action, details, signature } = req.body
    const userId = req.user!.id

    // Verify document access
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

    // Create audit entry
    const auditEntry = await prisma.auditEntry.create({
      data: {
        docId: document.id,
        userId,
        action,
        details,
        signature,
      },
    })

    res.status(201).json({
      auditEntry: {
        id: auditEntry.id,
        action: auditEntry.action,
        details: auditEntry.details,
        signature: auditEntry.signature,
        createdAt: auditEntry.createdAt,
      },
    })
  } catch (error) {
    next(error)
  }
})

// Get audit entries for a document
router.get('/:docId', authenticateToken, async (req, res, next) => {
  try {
    const { docId } = req.params
    const { since } = req.query
    const userId = req.user!.id

    // Verify document access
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

    // Build query
    const whereClause: any = {
      docId: document.id,
    }

    if (since) {
      whereClause.createdAt = {
        gte: new Date(since as string),
      }
    }

    // Get audit entries
    const auditEntries = await prisma.auditEntry.findMany({
      where: whereClause,
      include: {
        user: {
          select: {
            id: true,
            email: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    })

    res.json({
      auditEntries: auditEntries.map(entry => ({
        id: entry.id,
        action: entry.action,
        details: entry.details,
        signature: entry.signature,
        user: entry.user,
        createdAt: entry.createdAt,
      })),
    })
  } catch (error) {
    next(error)
  }
})

// Verify audit entry signature
router.post('/:docId/verify', [
  body('auditEntryId').isString().isLength({ min: 1 }),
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

    const { docId } = req.params
    const { auditEntryId } = req.body
    const userId = req.user!.id

    // Verify document access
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

    // Get audit entry
    const auditEntry = await prisma.auditEntry.findFirst({
      where: {
        id: auditEntryId,
        docId: document.id,
      },
      include: {
        user: {
          select: {
            signingKey: true,
          },
        },
      },
    })

    if (!auditEntry) {
      return res.status(404).json({
        error: {
          message: 'Audit entry not found',
        },
      })
    }

    // In a real implementation, this would verify the Ed25519 signature
    // For demo purposes, return mock verification result
    const isValid = true // Mock verification

    res.json({
      isValid,
      auditEntry: {
        id: auditEntry.id,
        action: auditEntry.action,
        details: auditEntry.details,
        signature: auditEntry.signature,
        createdAt: auditEntry.createdAt,
      },
    })
  } catch (error) {
    next(error)
  }
})

export { router as auditRoutes }