import '@testing-library/jest-dom'

// Mock WebCrypto API
Object.defineProperty(global, 'crypto', {
  value: {
    getRandomValues: (arr) => {
      for (let i = 0; i < arr.length; i++) {
        arr[i] = Math.floor(Math.random() * 256)
      }
      return arr
    },
    subtle: {
      importKey: jest.fn(),
      exportKey: jest.fn(),
      generateKey: jest.fn(),
      encrypt: jest.fn(),
      decrypt: jest.fn(),
      sign: jest.fn(),
      verify: jest.fn(),
      deriveKey: jest.fn(),
      digest: jest.fn(),
    },
  },
})

// Mock IndexedDB
const mockIndexedDB = {
  open: jest.fn(() => ({
    result: {
      createObjectStore: jest.fn(),
      transaction: jest.fn(() => ({
        objectStore: jest.fn(() => ({
          add: jest.fn(),
          get: jest.fn(),
          put: jest.fn(),
          delete: jest.fn(),
        })),
      })),
    },
    onsuccess: null,
    onerror: null,
    onupgradeneeded: null,
  })),
}

Object.defineProperty(global, 'indexedDB', {
  value: mockIndexedDB,
})

// Mock localStorage
const localStorageMock = {
  getItem: jest.fn(),
  setItem: jest.fn(),
  removeItem: jest.fn(),
  clear: jest.fn(),
}
Object.defineProperty(window, 'localStorage', {
  value: localStorageMock,
})

// Mock fetch
global.fetch = jest.fn()

// Mock WASM module
jest.mock('@/lib/wasm_bindings', () => ({
  VaultSearch: jest.fn().mockImplementation(() => ({
    init: jest.fn(),
    search: jest.fn(),
    indexDocument: jest.fn(),
    encrypt: jest.fn(),
    decrypt: jest.fn(),
    tokenize: jest.fn(),
  })),
}))