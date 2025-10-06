import { Router } from 'express'
import { body, validationResult } from 'express-validator'
import { PrismaClient } from '@prisma/client'
import { createError } from '../middleware/errorHandler'
import { authenticateToken } from '../middleware/auth'

const router = Router()
const prisma = new PrismaClient()

// Create capability (share link)
router.post('/capabilities', [
  body('docId').isString().isLength({ min: 1 }),
  body('permissions').isArray().isLength({ min: 1 }),
  body('expiresIn').isInt({ min: 1, max: 365 }),
  body('recipientEmail').optional().isEmail(),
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

    const { docId, permissions, expiresIn, recipientEmail } = req.body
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

    // Generate capability ID
    const capabilityId = `cap_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`

    // Calculate expiration date
    const expiresAt = new Date()
    expiresAt.setDate(expiresAt.getDate() + expiresIn)

    // Create capability
    const capability = await prisma.capability.create({
      data: {
        capabilityId,
        docId: document.id,
        ownerId: userId,
        recipientEmail,
        permissions,
        expiresAt,
      },
    })

    res.status(201).json({
      capability: {
        id: capability.id,
        capabilityId: capability.capabilityId,
        docId: document.docId,
        permissions: capability.permissions,
        expiresAt: capability.expiresAt,
        createdAt: capability.createdAt,
        shareUrl: `${process.env.CORS_ORIGIN}/share/${capability.capabilityId}`,
      },
    })
  } catch (error) {
    next(error)
  }
})

// Get capabilities for a document
router.get('/capabilities/:docId', authenticateToken, async (req, res, next) => {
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

    // Get capabilities
    const capabilities = await prisma.capability.findMany({
      where: {
        docId: document.id,
        ownerId: userId,
        isRevoked: false,
      },
      orderBy: { createdAt: 'desc' },
    })

    res.json({
      capabilities: capabilities.map(cap => ({
        id: cap.id,
        capabilityId: cap.capabilityId,
        recipientEmail: cap.recipientEmail,
        permissions: cap.permissions,
        expiresAt: cap.expiresAt,
        createdAt: cap.createdAt,
        shareUrl: `${process.env.CORS_ORIGIN}/share/${cap.capabilityId}`,
      })),
    })
  } catch (error) {
    next(error)
  }
})

// Revoke capability
router.delete('/capabilities/:capabilityId', authenticateToken, async (req, res, next) => {
  try {
    const { capabilityId } = req.params
    const userId = req.user!.id

    // Find capability
    const capability = await prisma.capability.findUnique({
      where: { capabilityId },
    })

    if (!capability) {
      return res.status(404).json({
        error: {
          message: 'Capability not found',
        },
      })
    }

    // Verify ownership
    if (capability.ownerId !== userId) {
      return res.status(403).json({
        error: {
          message: 'Not authorized to revoke this capability',
        },
      })
    }

    // Revoke capability
    await prisma.capability.update({
      where: { id: capability.id },
      data: { isRevoked: true },
    })

    res.json({
      message: 'Capability revoked successfully',
    })
  } catch (error) {
    next(error)
  }
})

// Get capability by ID (for share link access)
router.get('/capabilities/:capabilityId/info', async (req, res, next) => {
  try {
    const { capabilityId } = req.params

    const capability = await prisma.capability.findUnique({
      where: { capabilityId },
      include: {
        owner: {
          select: {
            id: true,
            email: true,
            publicKey: true,
            signingKey: true,
          },
        },
      },
    })

    if (!capability) {
      return res.status(404).json({
        error: {
          message: 'Share link not found',
        },
      })
    }

    // Check if capability is revoked or expired
    if (capability.isRevoked) {
      return res.status(410).json({
        error: {
          message: 'Share link has been revoked',
        },
      })
    }

    if (capability.expiresAt < new Date()) {
      return res.status(410).json({
        error: {
          message: 'Share link has expired',
        },
      })
    }

    res.json({
      capability: {
        id: capability.id,
        capabilityId: capability.capabilityId,
        permissions: capability.permissions,
        expiresAt: capability.expiresAt,
        owner: capability.owner,
      },
    })
  } catch (error) {
    next(error)
  }
})

export { router as shareRoutes }