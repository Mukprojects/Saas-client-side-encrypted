import CryptoJS from 'crypto-js'

// Crypto utilities for client-side encryption
export class CryptoUtils {
  private static readonly ALGORITHM = 'AES-GCM'
  private static readonly KEY_SIZE = 256
  private static readonly IV_SIZE = 12 // 96 bits for GCM
  private static readonly TAG_SIZE = 16 // 128 bits for GCM

  // Generate a random 256-bit key
  static generateKey(): Uint8Array {
    return crypto.getRandomValues(new Uint8Array(32))
  }

  // Generate a random IV for GCM
  static generateIV(): Uint8Array {
    return crypto.getRandomValues(new Uint8Array(12))
  }

  // Encrypt data with AES-GCM
  static async encrypt(data: Uint8Array, key: Uint8Array): Promise<{
    ciphertext: Uint8Array
    iv: Uint8Array
    tag: Uint8Array
  }> {
    const iv = this.generateIV()
    const cryptoKey = await crypto.subtle.importKey(
      'raw',
      key,
      { name: this.ALGORITHM },
      false,
      ['encrypt']
    )

    const ciphertext = await crypto.subtle.encrypt(
      { name: this.ALGORITHM, iv },
      cryptoKey,
      data
    )

    // Extract tag from the end of ciphertext
    const tag = new Uint8Array(ciphertext.slice(-16))
    const actualCiphertext = new Uint8Array(ciphertext.slice(0, -16))

    return {
      ciphertext: actualCiphertext,
      iv,
      tag
    }
  }

  // Decrypt data with AES-GCM
  static async decrypt(
    ciphertext: Uint8Array,
    key: Uint8Array,
    iv: Uint8Array,
    tag: Uint8Array
  ): Promise<Uint8Array> {
    const cryptoKey = await crypto.subtle.importKey(
      'raw',
      key,
      { name: this.ALGORITHM },
      false,
      ['decrypt']
    )

    // Combine ciphertext and tag
    const combined = new Uint8Array(ciphertext.length + tag.length)
    combined.set(ciphertext)
    combined.set(tag, ciphertext.length)

    const plaintext = await crypto.subtle.decrypt(
      { name: this.ALGORITHM, iv },
      cryptoKey,
      combined
    )

    return new Uint8Array(plaintext)
  }

  // Derive key using HKDF
  static deriveKey(
    inputKey: Uint8Array,
    salt: Uint8Array,
    info: string
  ): Uint8Array {
    // Using CryptoJS for HKDF since WebCrypto doesn't have it
    const inputKeyWordArray = CryptoJS.lib.WordArray.create(inputKey)
    const saltWordArray = CryptoJS.lib.WordArray.create(salt)
    const infoWordArray = CryptoJS.enc.Utf8.parse(info)

    const hkdf = CryptoJS.algo.HMAC.create(CryptoJS.algo.SHA256, inputKeyWordArray)
    hkdf.update(saltWordArray)
    hkdf.update(infoWordArray)
    hkdf.update(CryptoJS.enc.Utf8.parse('\x01'))

    const result = hkdf.finalize()
    return new Uint8Array(result.words.length * 4)
  }

  // Generate key pair for ECDH (X25519)
  static async generateKeyPair(): Promise<CryptoKeyPair> {
    return await crypto.subtle.generateKey(
      {
        name: 'X25519',
        namedCurve: 'X25519'
      },
      true,
      ['deriveKey']
    )
  }

  // Generate signing key pair (Ed25519)
  static async generateSigningKeyPair(): Promise<CryptoKeyPair> {
    return await crypto.subtle.generateKey(
      {
        name: 'Ed25519',
        namedCurve: 'Ed25519'
      },
      true,
      ['sign', 'verify']
    )
  }

  // Perform ECDH key agreement
  static async deriveSharedSecret(
    privateKey: CryptoKey,
    publicKey: CryptoKey
  ): Promise<Uint8Array> {
    const sharedSecret = await crypto.subtle.deriveKey(
      {
        name: 'X25519',
        public: publicKey
      },
      privateKey,
      {
        name: 'HKDF',
        hash: 'SHA-256',
        salt: new Uint8Array(32),
        info: new Uint8Array(0)
      },
      false,
      ['deriveKey']
    )

    const rawKey = await crypto.subtle.exportKey('raw', sharedSecret)
    return new Uint8Array(rawKey)
  }

  // Sign data with Ed25519
  static async sign(data: Uint8Array, privateKey: CryptoKey): Promise<Uint8Array> {
    const signature = await crypto.subtle.sign('Ed25519', privateKey, data)
    return new Uint8Array(signature)
  }

  // Verify signature with Ed25519
  static async verify(
    data: Uint8Array,
    signature: Uint8Array,
    publicKey: CryptoKey
  ): Promise<boolean> {
    return await crypto.subtle.verify('Ed25519', publicKey, signature, data)
  }

  // Hash data with SHA-256
  static async hash(data: Uint8Array): Promise<Uint8Array> {
    const hash = await crypto.subtle.digest('SHA-256', data)
    return new Uint8Array(hash)
  }

  // Convert Uint8Array to base64
  static toBase64(data: Uint8Array): string {
    return btoa(String.fromCharCode(...data))
  }

  // Convert base64 to Uint8Array
  static fromBase64(base64: string): Uint8Array {
    const binary = atob(base64)
    return new Uint8Array(binary.length).map((_, i) => binary.charCodeAt(i))
  }

  // Convert Uint8Array to hex string
  static toHex(data: Uint8Array): string {
    return Array.from(data)
      .map(b => b.toString(16).padStart(2, '0'))
      .join('')
  }

  // Convert hex string to Uint8Array
  static fromHex(hex: string): Uint8Array {
    const bytes = []
    for (let i = 0; i < hex.length; i += 2) {
      bytes.push(parseInt(hex.substr(i, 2), 16))
    }
    return new Uint8Array(bytes)
  }
}