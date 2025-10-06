import { Client } from 'minio'

// Initialize MinIO client
const minioClient = new Client({
  endPoint: process.env.MINIO_ENDPOINT!,
  port: parseInt(process.env.MINIO_PORT || '9000'),
  useSSL: process.env.MINIO_USE_SSL === 'true',
  accessKey: process.env.MINIO_ACCESS_KEY!,
  secretKey: process.env.MINIO_SECRET_KEY!,
})

const BUCKET_NAME = process.env.MINIO_BUCKET || 'vaultsearch'

// Ensure bucket exists
export const ensureBucketExists = async () => {
  try {
    const exists = await minioClient.bucketExists(BUCKET_NAME)
    if (!exists) {
      await minioClient.makeBucket(BUCKET_NAME, 'us-east-1')
      console.log(`Created bucket: ${BUCKET_NAME}`)
    }
  } catch (error) {
    console.error('Error ensuring bucket exists:', error)
    throw error
  }
}

// Upload object to MinIO
export const uploadToObjectStore = async (
  objectId: string,
  data: Buffer | Uint8Array,
  contentType: string = 'application/octet-stream'
): Promise<string> => {
  try {
    await ensureBucketExists()
    
    const result = await minioClient.putObject(
      BUCKET_NAME,
      objectId,
      data,
      data.length,
      {
        'Content-Type': contentType,
        'Content-Encoding': 'gzip',
      }
    )

    return result.etag
  } catch (error) {
    console.error('Error uploading to object store:', error)
    throw error
  }
}

// Download object from MinIO
export const downloadFromObjectStore = async (objectId: string): Promise<Buffer> => {
  try {
    const stream = await minioClient.getObject(BUCKET_NAME, objectId)
    
    const chunks: Buffer[] = []
    return new Promise((resolve, reject) => {
      stream.on('data', (chunk) => {
        chunks.push(chunk)
      })
      
      stream.on('end', () => {
        resolve(Buffer.concat(chunks))
      })
      
      stream.on('error', (error) => {
        reject(error)
      })
    })
  } catch (error) {
    console.error('Error downloading from object store:', error)
    throw error
  }
}

// Delete object from MinIO
export const deleteFromObjectStore = async (objectId: string): Promise<void> => {
  try {
    await minioClient.removeObject(BUCKET_NAME, objectId)
  } catch (error) {
    console.error('Error deleting from object store:', error)
    throw error
  }
}

// Get object metadata
export const getObjectMetadata = async (objectId: string) => {
  try {
    const stat = await minioClient.statObject(BUCKET_NAME, objectId)
    return {
      size: stat.size,
      lastModified: stat.lastModified,
      etag: stat.etag,
      contentType: stat.metaData['content-type'],
    }
  } catch (error) {
    console.error('Error getting object metadata:', error)
    throw error
  }
}