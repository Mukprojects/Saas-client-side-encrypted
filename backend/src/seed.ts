import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'

const prisma = new PrismaClient()

async function main() {
  console.log('🌱 Seeding database...')

  // Create test users
  const users = await Promise.all([
    prisma.user.upsert({
      where: { email: 'demo@vaultsearch.app' },
      update: {},
      create: {
        email: 'demo@vaultsearch.app',
        publicKey: 'demo-public-key-1',
        signingKey: 'demo-signing-key-1',
      },
    }),
    prisma.user.upsert({
      where: { email: 'test@vaultsearch.app' },
      update: {},
      create: {
        email: 'test@vaultsearch.app',
        publicKey: 'demo-public-key-2',
        signingKey: 'demo-signing-key-2',
      },
    }),
  ])

  console.log(`✅ Created ${users.length} users`)

  // Create test documents
  const documents = await Promise.all([
    prisma.document.upsert({
      where: { docId: 'doc-1' },
      update: {},
      create: {
        docId: 'doc-1',
        ownerId: users[0].id,
        title: 'Sample Document.pdf',
        size: 1024000,
        mimeType: 'application/pdf',
        ciphertextRef: 'encrypted-doc-1',
        metadataRef: 'metadata-doc-1',
      },
    }),
    prisma.document.upsert({
      where: { docId: 'doc-2' },
      update: {},
      create: {
        docId: 'doc-2',
        ownerId: users[0].id,
        title: 'Technical Specification.docx',
        size: 2048000,
        mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        ciphertextRef: 'encrypted-doc-2',
        metadataRef: 'metadata-doc-2',
      },
    }),
  ])

  console.log(`✅ Created ${documents.length} documents`)

  // Create test index shards
  const shards = await Promise.all([
    prisma.indexShard.upsert({
      where: { docId_shardId: { docId: documents[0].id, shardId: 0 } },
      update: {},
      create: {
        docId: documents[0].id,
        shardId: 0,
        objectRef: 'encrypted-shard-1-0',
        size: 65536,
      },
    }),
    prisma.indexShard.upsert({
      where: { docId_shardId: { docId: documents[1].id, shardId: 0 } },
      update: {},
      create: {
        docId: documents[1].id,
        shardId: 0,
        objectRef: 'encrypted-shard-2-0',
        size: 131072,
      },
    }),
  ])

  console.log(`✅ Created ${shards.length} index shards`)

  // Create test capabilities
  const capabilities = await Promise.all([
    prisma.capability.upsert({
      where: { capabilityId: 'cap-1' },
      update: {},
      create: {
        capabilityId: 'cap-1',
        docId: documents[0].id,
        ownerId: users[0].id,
        recipientEmail: 'test@vaultsearch.app',
        permissions: ['read'],
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days
      },
    }),
  ])

  console.log(`✅ Created ${capabilities.length} capabilities`)

  // Create test audit entries
  const auditEntries = await Promise.all([
    prisma.auditEntry.create({
      data: {
        docId: documents[0].id,
        userId: users[0].id,
        action: 'create',
        details: JSON.stringify({ title: 'Sample Document.pdf', size: 1024000 }),
        signature: 'demo-signature-1',
      },
    }),
    prisma.auditEntry.create({
      data: {
        docId: documents[0].id,
        userId: users[0].id,
        action: 'share',
        details: JSON.stringify({ capabilityId: 'cap-1', recipient: 'test@vaultsearch.app' }),
        signature: 'demo-signature-2',
      },
    }),
  ])

  console.log(`✅ Created ${auditEntries.length} audit entries`)

  console.log('🎉 Database seeded successfully!')
}

main()
  .catch((e) => {
    console.error('❌ Seeding failed:', e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })