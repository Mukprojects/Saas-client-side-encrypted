use std::collections::HashSet;

pub struct Tokenizer {
    stopwords: HashSet<String>,
}

impl Tokenizer {
    pub fn new() -> Self {
        let stopwords = Self::get_stopwords();
        Self { stopwords }
    }

    pub fn tokenize(&self, text: &str) -> Vec<String> {
        text
            .to_lowercase()
            .chars()
            .map(|c| if c.is_alphanumeric() || c.is_whitespace() { c } else { ' ' })
            .collect::<String>()
            .split_whitespace()
            .filter(|token| token.len() > 2 && !self.stopwords.contains(*token))
            .map(|token| self.stem(token))
            .collect()
    }

    fn stem(&self, word: &str) -> String {
        // Simple Porter stemming implementation
        let mut result = word.to_string();
        
        // Remove common suffixes
        if result.ends_with("ing") && result.len() > 5 {
            result.truncate(result.len() - 3);
        } else if result.ends_with("ed") && result.len() > 4 {
            result.truncate(result.len() - 2);
        } else if result.ends_with("ly") && result.len() > 4 {
            result.truncate(result.len() - 2);
        } else if result.ends_with("s") && result.len() > 3 {
            result.truncate(result.len() - 1);
        }
        
        result
    }

    fn get_stopwords() -> HashSet<String> {
        let words = vec![
            "a", "an", "and", "are", "as", "at", "be", "by", "for", "from",
            "has", "he", "in", "is", "it", "its", "of", "on", "that", "the",
            "to", "was", "will", "with", "this", "these", "they", "them",
            "their", "there", "then", "than", "can", "could", "would", "should",
            "may", "might", "must", "shall", "have", "had", "having", "been",
            "being", "do", "does", "did", "doing", "done", "get", "got", "getting",
            "go", "went", "going", "gone", "come", "came", "coming", "make",
            "made", "making", "take", "took", "taking", "taken", "see", "saw",
            "seeing", "seen", "know", "knew", "knowing", "known", "think",
            "thought", "thinking", "want", "wanted", "wanting", "need", "needed",
            "needing", "use", "used", "using", "work", "worked", "working",
            "call", "called", "calling", "try", "tried", "trying", "ask",
            "asked", "asking", "feel", "felt", "feeling", "become", "became",
            "becoming", "leave", "left", "leaving", "put", "puts", "putting",
            "mean", "meant", "meaning", "keep", "kept", "keeping", "let",
            "lets", "letting", "begin", "began", "beginning", "begun", "seem",
            "seemed", "seeming", "help", "helped", "helping", "show", "showed",
            "showing", "shown", "hear", "heard", "hearing", "play", "played",
            "playing", "run", "ran", "running", "move", "moved", "moving",
            "live", "lived", "living", "believe", "believed", "believing",
            "hold", "held", "holding", "bring", "brought", "bringing", "happen",
            "happened", "happening", "write", "wrote", "writing", "written",
            "provide", "provided", "providing", "sit", "sat", "sitting", "stand",
            "stood", "standing", "lose", "lost", "losing", "pay", "paid",
            "paying", "meet", "met", "meeting", "include", "included", "including",
            "continue", "continued", "continuing", "set", "sets", "setting",
            "learn", "learned", "learning", "change", "changed", "changing",
            "lead", "led", "leading", "understand", "understood", "understanding",
            "watch", "watched", "watching", "follow", "followed", "following",
            "stop", "stopped", "stopping", "create", "created", "creating",
            "speak", "spoke", "speaking", "spoken", "read", "reading", "allow",
            "allowed", "allowing", "add", "added", "adding", "spend", "spent",
            "spending", "grow", "grew", "growing", "grown", "open", "opened",
            "opening", "walk", "walked", "walking", "win", "won", "winning",
            "offer", "offered", "offering", "remember", "remembered", "remembering",
            "love", "loved", "loving", "consider", "considered", "considering",
            "appear", "appeared", "appearing", "buy", "bought", "buying",
            "wait", "waited", "waiting", "serve", "served", "serving",
            "die", "died", "dying", "send", "sent", "sending", "expect",
            "expected", "expecting", "build", "built", "building", "stay",
            "stayed", "staying", "fall", "fell", "falling", "fallen",
            "cut", "cuts", "cutting", "reach", "reached", "reaching",
            "kill", "killed", "killing", "remain", "remained", "remaining",
        ];
        
        words.into_iter().map(|s| s.to_string()).collect()
    }
}