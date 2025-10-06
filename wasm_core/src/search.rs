use std::collections::{HashMap, HashSet};
use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SearchResult {
    pub doc_id: String,
    pub title: String,
    pub snippet: String,
    pub score: f64,
    pub match_type: String,
}

#[derive(Debug, Clone)]
pub struct SearchOptions {
    pub max_results: Option<u32>,
    pub min_score: Option<f64>,
    pub search_type: Option<String>,
}

impl Default for SearchOptions {
    fn default() -> Self {
        Self {
            max_results: Some(50),
            min_score: Some(0.1),
            search_type: Some("hybrid".to_string()),
        }
    }
}

#[derive(Debug, Clone)]
pub struct Document {
    pub id: String,
    pub title: String,
    pub content: String,
    pub tokens: Vec<String>,
    pub embeddings: Vec<f32>,
    pub length: usize,
}

#[derive(Debug, Clone)]
pub struct InvertedIndex {
    pub term_to_docs: HashMap<String, Vec<(String, u32)>>, // term -> [(doc_id, term_freq)]
    pub doc_lengths: HashMap<String, usize>,
    pub total_docs: u32,
}

pub struct SearchEngine {
    documents: HashMap<String, Document>,
    inverted_index: InvertedIndex,
    tokenizer: crate::tokenizer::Tokenizer,
}

impl SearchEngine {
    pub fn new() -> Self {
        Self {
            documents: HashMap::new(),
            inverted_index: InvertedIndex {
                term_to_docs: HashMap::new(),
                doc_lengths: HashMap::new(),
                total_docs: 0,
            },
            tokenizer: crate::tokenizer::Tokenizer::new(),
        }
    }

    pub fn index_document(&mut self, doc_id: &str, content: &str) -> Result<(), String> {
        let tokens = self.tokenizer.tokenize(content);
        let embeddings = self.create_embeddings(content)?;
        
        let document = Document {
            id: doc_id.to_string(),
            title: self.extract_title(content),
            content: content.to_string(),
            tokens: tokens.clone(),
            embeddings,
            length: content.len(),
        };

        // Update inverted index
        let mut term_freqs: HashMap<String, u32> = HashMap::new();
        for token in &tokens {
            *term_freqs.entry(token.clone()).or_insert(0) += 1;
        }

        for (term, freq) in term_freqs {
            self.inverted_index.term_to_docs
                .entry(term)
                .or_insert_with(Vec::new)
                .push((doc_id.to_string(), freq));
        }

        self.inverted_index.doc_lengths.insert(doc_id.to_string(), document.length);
        self.inverted_index.total_docs += 1;
        self.documents.insert(doc_id.to_string(), document);

        Ok(())
    }

    pub fn search(&self, query: &str, options: &SearchOptions) -> Result<Vec<SearchResult>, String> {
        let query_tokens = self.tokenizer.tokenize(query);
        let query_embeddings = self.create_embeddings(query)?;

        let mut results = Vec::new();

        // Boolean/BM25 search
        if options.search_type.as_ref().map_or(true, |t| t == "boolean" || t == "hybrid") {
            let boolean_results = self.boolean_search(&query_tokens, options)?;
            results.extend(boolean_results);
        }

        // Semantic search
        if options.search_type.as_ref().map_or(true, |t| t == "semantic" || t == "hybrid") {
            let semantic_results = self.semantic_search(&query_embeddings, options)?;
            results.extend(semantic_results);
        }

        // Remove duplicates and merge scores
        let mut merged_results: HashMap<String, SearchResult> = HashMap::new();
        for result in results {
            if let Some(existing) = merged_results.get_mut(&result.doc_id) {
                existing.score = (existing.score + result.score) / 2.0;
                if result.match_type == "hybrid" {
                    existing.match_type = "hybrid".to_string();
                }
            } else {
                merged_results.insert(result.doc_id.clone(), result);
            }
        }

        let mut final_results: Vec<SearchResult> = merged_results.into_values().collect();
        
        // Sort by score
        final_results.sort_by(|a, b| b.score.partial_cmp(&a.score).unwrap_or(std::cmp::Ordering::Equal));

        // Apply filters
        if let Some(min_score) = options.min_score {
            final_results.retain(|r| r.score >= min_score);
        }

        if let Some(max_results) = options.max_results {
            final_results.truncate(max_results as usize);
        }

        Ok(final_results)
    }

    fn boolean_search(&self, query_tokens: &[String], options: &SearchOptions) -> Result<Vec<SearchResult>, String> {
        let mut doc_scores: HashMap<String, f64> = HashMap::new();
        let avg_doc_length = self.calculate_avg_doc_length();

        for token in query_tokens {
            if let Some(doc_freqs) = self.inverted_index.term_to_docs.get(token) {
                let doc_freq = doc_freqs.len() as u32;
                
                for (doc_id, term_freq) in doc_freqs {
                    let doc_length = self.inverted_index.doc_lengths.get(doc_id).unwrap_or(&1) as u32;
                    let score = calculate_bm25_score(
                        *term_freq,
                        doc_length,
                        avg_doc_length,
                        doc_freq,
                        self.inverted_index.total_docs,
                    );
                    
                    *doc_scores.entry(doc_id.clone()).or_insert(0.0) += score;
                }
            }
        }

        let mut results = Vec::new();
        for (doc_id, score) in doc_scores {
            if let Some(doc) = self.documents.get(&doc_id) {
                results.push(SearchResult {
                    doc_id: doc_id.clone(),
                    title: doc.title.clone(),
                    snippet: self.extract_snippet(&doc.content, query_tokens),
                    score,
                    match_type: "boolean".to_string(),
                });
            }
        }

        Ok(results)
    }

    fn semantic_search(&self, query_embeddings: &[f32], options: &SearchOptions) -> Result<Vec<SearchResult>, String> {
        let mut results = Vec::new();

        for (doc_id, doc) in &self.documents {
            let similarity = calculate_cosine_similarity(query_embeddings, &doc.embeddings);
            
            if similarity > 0.1 { // Minimum similarity threshold
                results.push(SearchResult {
                    doc_id: doc_id.clone(),
                    title: doc.title.clone(),
                    snippet: self.extract_snippet(&doc.content, &[]),
                    score: similarity,
                    match_type: "semantic".to_string(),
                });
            }
        }

        Ok(results)
    }

    fn create_embeddings(&self, text: &str) -> Result<Vec<f32>, String> {
        // Simple embedding creation - in production, use a proper embedding model
        let tokens = self.tokenizer.tokenize(text);
        let mut embedding = vec![0.0; 384]; // 384-dimensional embedding

        for token in tokens {
            let hash = self.hash_token(&token);
            let index = (hash % 384) as usize;
            embedding[index] += 1.0;
        }

        // Normalize
        let magnitude: f32 = embedding.iter().map(|x| x * x).sum::<f32>().sqrt();
        if magnitude > 0.0 {
            for val in &mut embedding {
                *val /= magnitude;
            }
        }

        Ok(embedding)
    }

    fn hash_token(&self, token: &str) -> u32 {
        let mut hash = 0u32;
        for byte in token.bytes() {
            hash = hash.wrapping_mul(31).wrapping_add(byte as u32);
        }
        hash
    }

    fn extract_title(&self, content: &str) -> String {
        // Extract first line or first 100 characters as title
        let first_line = content.lines().next().unwrap_or("");
        if first_line.len() > 100 {
            format!("{}...", &first_line[..97])
        } else {
            first_line.to_string()
        }
    }

    fn extract_snippet(&self, content: &str, query_tokens: &[String]) -> String {
        let sentences: Vec<&str> = content.split(|c| c == '.' || c == '!' || c == '?').collect();
        
        if sentences.is_empty() {
            return if content.len() > 200 {
                format!("{}...", &content[..197])
            } else {
                content.to_string()
            };
        }

        // Find sentence with most query token matches
        let mut best_sentence = sentences[0];
        let mut best_score = 0;

        for sentence in &sentences {
            let lower_sentence = sentence.to_lowercase();
            let mut score = 0;
            for token in query_tokens {
                if lower_sentence.contains(token) {
                    score += 1;
                }
            }
            if score > best_score {
                best_score = score;
                best_sentence = sentence;
            }
        }

        let snippet = best_sentence.trim();
        if snippet.len() > 200 {
            format!("{}...", &snippet[..197])
        } else {
            snippet.to_string()
        }
    }

    fn calculate_avg_doc_length(&self) -> f64 {
        if self.inverted_index.doc_lengths.is_empty() {
            return 1.0;
        }
        
        let total_length: usize = self.inverted_index.doc_lengths.values().sum();
        total_length as f64 / self.inverted_index.doc_lengths.len() as f64
    }

    pub fn get_stats(&self) -> HashMap<String, serde_json::Value> {
        let mut stats = HashMap::new();
        stats.insert("total_documents".to_string(), serde_json::Value::Number(serde_json::Number::from(self.documents.len())));
        stats.insert("total_terms".to_string(), serde_json::Value::Number(serde_json::Number::from(self.inverted_index.term_to_docs.len())));
        stats.insert("avg_doc_length".to_string(), serde_json::Value::Number(serde_json::Number::from_f64(self.calculate_avg_doc_length()).unwrap()));
        stats
    }
}

pub fn calculate_bm25_score(
    term_freq: u32,
    doc_length: u32,
    avg_doc_length: f64,
    doc_freq: u32,
    total_docs: u32,
) -> f64 {
    let k1 = 1.2;
    let b = 0.75;
    
    let idf = ((total_docs - doc_freq + 0.5) as f64 / (doc_freq + 0.5) as f64).ln();
    let tf = (term_freq as f64 * (k1 + 1.0)) / (term_freq as f64 + k1 * (1.0 - b + b * (doc_length as f64 / avg_doc_length)));
    
    idf * tf
}

pub fn calculate_cosine_similarity(a: &[f32], b: &[f32]) -> f64 {
    if a.len() != b.len() {
        return 0.0;
    }

    let mut dot_product = 0.0;
    let mut norm_a = 0.0;
    let mut norm_b = 0.0;

    for i in 0..a.len() {
        dot_product += a[i] as f64 * b[i] as f64;
        norm_a += (a[i] as f64).powi(2);
        norm_b += (b[i] as f64).powi(2);
    }

    if norm_a == 0.0 || norm_b == 0.0 {
        return 0.0;
    }

    dot_product / (norm_a.sqrt() * norm_b.sqrt())
}