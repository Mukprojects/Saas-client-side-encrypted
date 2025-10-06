import { Router } from 'express'
import { body, validationResult } from 'express-validator'
import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import { createError } from '../middleware/errorHandler'

const router = Router()
const prisma = new PrismaClient()

// Register new user
router.post('/register', [
  body('email').isEmail().normalizeEmail(),
  body('publicKey').isString().isLength({ min: 1 }),
  body('signingKey').isString().isLength({ min: 1 }),
], async (req, res, next) => {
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

    const { email, publicKey, signingKey } = req.body

    // Check if user already exists
    const existingUser = await prisma.user.findUnique({
      where: { email }
    })

    if (existingUser) {
      return res.status(409).json({
        error: {
          message: 'User already exists',
        },
      })
    }

    // Create new user
    const user = await prisma.user.create({
      data: {
        email,
        publicKey,
        signingKey,
      },
    })

    // Generate JWT token
    const token = jwt.sign(
      { userId: user.id, email: user.email },
      process.env.JWT_SECRET!,
      { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
    )

    res.status(201).json({
      user: {
        id: user.id,
        email: user.email,
        publicKey: user.publicKey,
        signingKey: user.signingKey,
        createdAt: user.createdAt,
      },
      token,
    })
  } catch (error) {
    next(error)
  }
})

// Login user
router.post('/login', [
  body('email').isEmail().normalizeEmail(),
], async (req, res, next) => {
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

    const { email } = req.body

    // Find user
    const user = await prisma.user.findUnique({
      where: { email }
    })

    if (!user) {
      return res.status(401).json({
        error: {
          message: 'Invalid credentials',
        },
      })
    }

    // Generate JWT token
    const token = jwt.sign(
      { userId: user.id, email: user.email },
      process.env.JWT_SECRET!,
      { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
    )

    res.json({
      user: {
        id: user.id,
        email: user.email,
        publicKey: user.publicKey,
        signingKey: user.signingKey,
        createdAt: user.createdAt,
      },
      token,
    })
  } catch (error) {
    next(error)
  }
})

// Get current user
router.get('/me', async (req, res, next) => {
  try {
    const token = req.headers.authorization?.replace('Bearer ', '')
    
    if (!token) {
      return res.status(401).json({
        error: {
          message: 'No token provided',
        },
      })
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET!) as any
    const user = await prisma.user.findUnique({
      where: { id: decoded.userId }
    })

    if (!user) {
      return res.status(401).json({
        error: {
          message: 'User not found',
        },
      })
    }

    res.json({
      user: {
        id: user.id,
        email: user.email,
        publicKey: user.publicKey,
        signingKey: user.signingKey,
        createdAt: user.createdAt,
      },
    })
  } catch (error) {
    next(error)
  }
})

export { router as authRoutes }