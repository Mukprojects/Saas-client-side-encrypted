import { CryptoUtils } from './crypto'

export interface User {
  id: string
  email: string
  publicKey: string
  signingKey: string
  createdAt: string
}

export async function createUser(email: string): Promise<User> {
  try {
    // Generate key pairs
    const ecdhKeyPair = await CryptoUtils.generateKeyPair()
    const signingKeyPair = await CryptoUtils.generateSigningKeyPair()

    // Export public keys
    const ecdhPublicKey = await crypto.subtle.exportKey('raw', ecdhKeyPair.publicKey)
    const signingPublicKey = await crypto.subtle.exportKey('raw', signingKeyPair.publicKey)

    const user: User = {
      id: crypto.randomUUID(),
      email,
      publicKey: CryptoUtils.toBase64(new Uint8Array(ecdhPublicKey)),
      signingKey: CryptoUtils.toBase64(new Uint8Array(signingPublicKey)),
      createdAt: new Date().toISOString()
    }

    // Store private keys in IndexedDB (encrypted with passphrase)
    await storePrivateKeys(user.id, ecdhKeyPair.privateKey, signingKeyPair.privateKey)

    return user
  } catch (error) {
    console.error('Failed to create user:', error)
    throw new Error('User creation failed')
  }
}

export async function authenticateUser(email: string, password: string): Promise<User> {
  // In a real implementation, this would verify credentials
  // For demo purposes, we'll create a new user
  return createUser(email)
}

async function storePrivateKeys(
  userId: string,
  ecdhPrivateKey: CryptoKey,
  signingPrivateKey: CryptoKey
): Promise<void> {
  // In a real implementation, this would store encrypted private keys in IndexedDB
  // For demo purposes, we'll store them in localStorage (not secure!)
  const ecdhPrivateKeyData = await crypto.subtle.exportKey('pkcs8', ecdhPrivateKey)
  const signingPrivateKeyData = await crypto.subtle.exportKey('pkcs8', signingPrivateKey)

  const keyData = {
    ecdh: CryptoUtils.toBase64(new Uint8Array(ecdhPrivateKeyData)),
    signing: CryptoUtils.toBase64(new Uint8Array(signingPrivateKeyData))
  }

  localStorage.setItem(`vaultsearch_keys_${userId}`, JSON.stringify(keyData))
}

export async function getPrivateKeys(userId: string): Promise<{
  ecdhPrivateKey: CryptoKey
  signingPrivateKey: CryptoKey
}> {
  const keyDataStr = localStorage.getItem(`vaultsearch_keys_${userId}`)
  if (!keyDataStr) {
    throw new Error('Private keys not found')
  }

  const keyData = JSON.parse(keyDataStr)
  
  const ecdhPrivateKeyData = CryptoUtils.fromBase64(keyData.ecdh)
  const signingPrivateKeyData = CryptoUtils.fromBase64(keyData.signing)

  const ecdhPrivateKey = await crypto.subtle.importKey(
    'pkcs8',
    ecdhPrivateKeyData,
    { name: 'X25519', namedCurve: 'X25519' },
    false,
    ['deriveKey']
  )

  const signingPrivateKey = await crypto.subtle.importKey(
    'pkcs8',
    signingPrivateKeyData,
    { name: 'Ed25519', namedCurve: 'Ed25519' },
    false,
    ['sign']
  )

  return { ecdhPrivateKey, signingPrivateKey }
}