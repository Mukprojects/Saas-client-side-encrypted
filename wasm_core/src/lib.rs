use wasm_bindgen::prelude::*;
use serde::{Deserialize, Serialize};
use std::collections::HashMap;
use std::sync::Mutex;

// Import the tokenizer module
mod tokenizer;
mod crypto;
mod search;

use tokenizer::Tokenizer;
use crypto::CryptoUtils;
use search::{SearchEngine, SearchResult, SearchOptions};

// When the `wee_alloc` feature is enabled, use `wee_alloc` as the global
// allocator.
#[cfg(feature = "wee_alloc")]
#[global_allocator]
static ALLOC: wee_alloc::WeeAlloc = wee_alloc::WeeAlloc::INIT;

// Enable console logging in debug mode
#[wasm_bindgen(start)]
pub fn main() {
    #[cfg(feature = "console_error_panic_hook")]
    console_error_panic_hook::set_once();
}

// Global state for the WASM module
static SEARCH_ENGINE: Mutex<Option<SearchEngine>> = Mutex::new(None);
static CRYPTO_UTILS: Mutex<Option<CryptoUtils>> = Mutex::new(None);

#[wasm_bindgen]
pub struct VaultSearch {
    search_engine: SearchEngine,
    crypto_utils: CryptoUtils,
}

#[wasm_bindgen]
impl VaultSearch {
    #[wasm_bindgen(constructor)]
    pub fn new() -> Self {
        let search_engine = SearchEngine::new();
        let crypto_utils = CryptoUtils::new();
        
        Self {
            search_engine,
            crypto_utils,
        }
    }

    /// Initialize the search engine with a master key
    #[wasm_bindgen]
    pub fn init(&mut self, master_key: &[u8]) -> Result<(), JsValue> {
        self.crypto_utils.set_master_key(master_key)?;
        Ok(())
    }

    /// Index a document for search
    #[wasm_bindgen]
    pub fn index_document(&mut self, doc_id: &str, content: &[u8]) -> Result<(), JsValue> {
        let text = String::from_utf8(content.to_vec())
            .map_err(|e| JsValue::from_str(&format!("Invalid UTF-8: {}", e)))?;
        
        self.search_engine.index_document(doc_id, &text)?;
        Ok(())
    }

    /// Search documents
    #[wasm_bindgen]
    pub fn search(&self, query: &str, options: Option<SearchOptions>) -> Result<Vec<SearchResult>, JsValue> {
        let opts = options.unwrap_or_default();
        self.search_engine.search(query, &opts)
            .map_err(|e| JsValue::from_str(&format!("Search error: {}", e)))
    }

    /// Decrypt and decompress an index shard
    #[wasm_bindgen]
    pub fn decrypt_shard(&self, encrypted_shard: &[u8]) -> Result<Vec<u8>, JsValue> {
        self.crypto_utils.decrypt_shard(encrypted_shard)
            .map_err(|e| JsValue::from_str(&format!("Decryption error: {}", e)))
    }

    /// Encrypt and compress an index shard
    #[wasm_bindgen]
    pub fn encrypt_shard(&self, shard_data: &[u8]) -> Result<Vec<u8>, JsValue> {
        self.crypto_utils.encrypt_shard(shard_data)
            .map_err(|e| JsValue::from_str(&format!("Encryption error: {}", e)))
    }

    /// Generate a random key
    #[wasm_bindgen]
    pub fn generate_key(&self) -> Vec<u8> {
        self.crypto_utils.generate_key()
    }

    /// Encrypt data with AES-GCM
    #[wasm_bindgen]
    pub fn encrypt(&self, data: &[u8], key: &[u8]) -> Result<Vec<u8>, JsValue> {
        self.crypto_utils.encrypt(data, key)
            .map_err(|e| JsValue::from_str(&format!("Encryption error: {}", e)))
    }

    /// Decrypt data with AES-GCM
    #[wasm_bindgen]
    pub fn decrypt(&self, encrypted_data: &[u8], key: &[u8]) -> Result<Vec<u8>, JsValue> {
        self.crypto_utils.decrypt(encrypted_data, key)
            .map_err(|e| JsValue::from_str(&format!("Decryption error: {}", e)))
    }

    /// Tokenize text
    #[wasm_bindgen]
    pub fn tokenize(&self, text: &str) -> Vec<String> {
        let tokenizer = Tokenizer::new();
        tokenizer.tokenize(text)
    }

    /// Get document statistics
    #[wasm_bindgen]
    pub fn get_stats(&self) -> JsValue {
        let stats = self.search_engine.get_stats();
        serde_wasm_bindgen::to_value(&stats).unwrap_or(JsValue::NULL)
    }
}

// Export the main struct
#[wasm_bindgen]
pub fn create_vault_search() -> VaultSearch {
    VaultSearch::new()
}

// Export individual functions for direct use
#[wasm_bindgen]
pub fn tokenize_text(text: &str) -> Vec<String> {
    let tokenizer = Tokenizer::new();
    tokenizer.tokenize(text)
}

#[wasm_bindgen]
pub fn calculate_bm25_score(
    term_freq: u32,
    doc_length: u32,
    avg_doc_length: f64,
    doc_freq: u32,
    total_docs: u32,
) -> f64 {
    search::calculate_bm25_score(term_freq, doc_length, avg_doc_length, doc_freq, total_docs)
}

#[wasm_bindgen]
pub fn calculate_cosine_similarity(a: &[f32], b: &[f32]) -> f64 {
    search::calculate_cosine_similarity(a, b)
}

// Export types for TypeScript
#[wasm_bindgen]
pub struct SearchResult {
    pub doc_id: String,
    pub title: String,
    pub snippet: String,
    pub score: f64,
    pub match_type: String,
}

#[wasm_bindgen]
impl SearchResult {
    #[wasm_bindgen(getter)]
    pub fn doc_id(&self) -> String {
        self.doc_id.clone()
    }

    #[wasm_bindgen(getter)]
    pub fn title(&self) -> String {
        self.title.clone()
    }

    #[wasm_bindgen(getter)]
    pub fn snippet(&self) -> String {
        self.snippet.clone()
    }

    #[wasm_bindgen(getter)]
    pub fn score(&self) -> f64 {
        self.score
    }

    #[wasm_bindgen(getter)]
    pub fn match_type(&self) -> String {
        self.match_type.clone()
    }
}

#[wasm_bindgen]
pub struct SearchOptions {
    pub max_results: Option<u32>,
    pub min_score: Option<f64>,
    pub search_type: Option<String>,
}

#[wasm_bindgen]
impl SearchOptions {
    #[wasm_bindgen(constructor)]
    pub fn new() -> Self {
        Self {
            max_results: None,
            min_score: None,
            search_type: None,
        }
    }

    #[wasm_bindgen(setter)]
    pub fn set_max_results(&mut self, max_results: u32) {
        self.max_results = Some(max_results);
    }

    #[wasm_bindgen(setter)]
    pub fn set_min_score(&mut self, min_score: f64) {
        self.min_score = Some(min_score);
    }

    #[wasm_bindgen(setter)]
    pub fn set_search_type(&mut self, search_type: String) {
        self.search_type = Some(search_type);
    }
}

impl Default for SearchOptions {
    fn default() -> Self {
        Self::new()
    }
}