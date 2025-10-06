use aes_gcm::{Aes256Gcm, Key, Nonce};
use aes_gcm::aead::{Aead, NewAead};
use sha2::{Sha256, Digest};
use hkdf::Hkdf;
use rand::Rng;
use brotli::enc::BrotliEncoderParams;
use std::io::Write;

pub struct CryptoUtils {
    master_key: Option<Vec<u8>>,
}

impl CryptoUtils {
    pub fn new() -> Self {
        Self { master_key: None }
    }

    pub fn set_master_key(&mut self, key: &[u8]) -> Result<(), String> {
        if key.len() != 32 {
            return Err("Master key must be 32 bytes".to_string());
        }
        self.master_key = Some(key.to_vec());
        Ok(())
    }

    pub fn generate_key(&self) -> Vec<u8> {
        let mut key = [0u8; 32];
        rand::thread_rng().fill(&mut key);
        key.to_vec()
    }

    pub fn encrypt(&self, data: &[u8], key: &[u8]) -> Result<Vec<u8>, String> {
        if key.len() != 32 {
            return Err("Key must be 32 bytes".to_string());
        }

        let cipher = Aes256Gcm::new(Key::from_slice(key));
        let nonce = self.generate_nonce();
        
        let ciphertext = cipher.encrypt(&nonce, data)
            .map_err(|e| format!("Encryption failed: {}", e))?;

        // Prepend nonce to ciphertext
        let mut result = nonce.to_vec();
        result.extend_from_slice(&ciphertext);
        Ok(result)
    }

    pub fn decrypt(&self, encrypted_data: &[u8], key: &[u8]) -> Result<Vec<u8>, String> {
        if key.len() != 32 {
            return Err("Key must be 32 bytes".to_string());
        }

        if encrypted_data.len() < 12 {
            return Err("Encrypted data too short".to_string());
        }

        let cipher = Aes256Gcm::new(Key::from_slice(key));
        let nonce = Nonce::from_slice(&encrypted_data[..12]);
        let ciphertext = &encrypted_data[12..];

        let plaintext = cipher.decrypt(nonce, ciphertext)
            .map_err(|e| format!("Decryption failed: {}", e))?;

        Ok(plaintext)
    }

    pub fn encrypt_shard(&self, shard_data: &[u8]) -> Result<Vec<u8>, String> {
        let master_key = self.master_key.as_ref()
            .ok_or("Master key not set")?;

        // Compress the shard data
        let compressed = self.compress_data(shard_data)?;

        // Encrypt the compressed data
        self.encrypt(&compressed, master_key)
    }

    pub fn decrypt_shard(&self, encrypted_shard: &[u8]) -> Result<Vec<u8>, String> {
        let master_key = self.master_key.as_ref()
            .ok_or("Master key not set")?;

        // Decrypt the shard
        let compressed = self.decrypt(encrypted_shard, master_key)?;

        // Decompress the data
        self.decompress_data(&compressed)
    }

    pub fn derive_key(&self, info: &str) -> Result<Vec<u8>, String> {
        let master_key = self.master_key.as_ref()
            .ok_or("Master key not set")?;

        let hk = Hkdf::<Sha256>::new(None, master_key);
        let mut derived_key = [0u8; 32];
        hk.expand(info.as_bytes(), &mut derived_key)
            .map_err(|e| format!("Key derivation failed: {}", e))?;

        Ok(derived_key.to_vec())
    }

    fn generate_nonce(&self) -> Nonce {
        let mut nonce = [0u8; 12];
        rand::thread_rng().fill(&mut nonce);
        Nonce::from_slice(&nonce)
    }

    fn compress_data(&self, data: &[u8]) -> Result<Vec<u8>, String> {
        let mut compressed = Vec::new();
        let params = BrotliEncoderParams {
            quality: 6,
            ..Default::default()
        };
        
        let mut encoder = brotli::enc::BrotliEncoder::with_params(
            &mut compressed,
            &params
        );
        
        encoder.write_all(data)
            .map_err(|e| format!("Compression failed: {}", e))?;
        
        encoder.finish()
            .map_err(|e| format!("Compression finish failed: {}", e))?;

        Ok(compressed)
    }

    fn decompress_data(&self, compressed_data: &[u8]) -> Result<Vec<u8>, String> {
        let mut decompressed = Vec::new();
        brotli::BrotliDecompress(&mut compressed_data, &mut decompressed)
            .map_err(|e| format!("Decompression failed: {}", e))?;

        Ok(decompressed)
    }
}