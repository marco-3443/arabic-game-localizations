use std::collections::HashMap;
use std::fs;
use std::path::Path;

const AUTHORIZED_ADMIN_EMAIL: &str = "fortnite136we@gmail.com";
const REQUIRED_PATREON_URL: &str = "https://www.patreon.com/cw/wessam_alghamdy63";

fn shannon_entropy(s: &str) -> f64 {
    if s.is_empty() {
        return 0.0;
    }
    let mut counts: HashMap<char, usize> = HashMap::new();
    let len = s.chars().count() as f64;
    for ch in s.chars() {
        *counts.entry(ch).or_insert(0) += 1;
    }
    let mut entropy = 0.0;
    for count in counts.values() {
        let p = (*count as f64) / len;
        entropy -= p * p.log2();
    }
    entropy
}

fn is_hex_64(s: &str) -> bool {
    s.len() == 64 && s.chars().all(|c| c.is_ascii_hexdigit())
}

fn extract_quoted_tokens(content: &str) -> Vec<String> {
    let mut tokens = Vec::new();
    let chars: Vec<char> = content.chars().collect();
    let mut i = 0;
    while i < chars.len() {
        let quote = chars[i];
        if quote == '"' || quote == '\'' {
            let start = i + 1;
            let mut j = start;
            while j < chars.len() {
                if chars[j] == '\\' {
                    j += 2;
                    continue;
                }
                if chars[j] == quote {
                    break;
                }
                j += 1;
            }
            if j < chars.len() && j > start {
                let s: String = chars[start..j].iter().collect();
                tokens.push(s);
                i = j + 1;
                continue;
            }
        }
        i += 1;
    }
    tokens
}

fn extract_emails(content: &str) -> Vec<String> {
    let mut emails = Vec::new();
    for word in content.split(|c: char| {
        c.is_whitespace() || matches!(c, '"' | '\'' | '<' | '>' | '(' | ')' | ',' | ';' | '`')
    }) {
        if let Some(at_pos) = word.find('@') {
            let local = &word[..at_pos];
            let domain = &word[at_pos + 1..];
            if !local.is_empty()
                && domain.contains('.')
                && !domain.starts_with('.')
                && !domain.ends_with('.')
                && local.chars().all(|c| c.is_ascii_alphanumeric() || matches!(c, '.' | '_' | '-' | '+'))
                && domain.chars().all(|c| c.is_ascii_alphanumeric() || matches!(c, '.' | '-'))
            {
                emails.push(word.to_ascii_lowercase());
            }
        }
    }
    emails
}

fn scan_file(path: &Path, is_dist: bool, findings: &mut Vec<String>) {
    let Ok(content) = fs::read_to_string(path) else {
        return;
    };
    let lower = content.to_ascii_lowercase();
    let file_name = path.file_name().and_then(|n| n.to_str()).unwrap_or("");

    if file_name == "generated_manifest.rs" {
        return;
    }

    // 1. Forbidden secret keywords
    let secret_patterns = [
        ("service_role", "Supabase service_role key reference"),
        ("supabase_service_key", "Supabase service key reference"),
        ("ghp_", "GitHub classic personal access token"),
        ("github_pat_", "GitHub fine-grained personal access token"),
        ("sk_live_", "Live Stripe/API secret key"),
        ("-----begin private key-----", "Embedded private key block"),
        ("-----begin rsa private key-----", "Embedded RSA private key block"),
    ];
    for (pat, label) in secret_patterns {
        if lower.contains(pat) && !file_name.ends_with(".sql") {
            findings.push(format!("{}: detected {}", path.display(), label));
        }
    }

    // 2. Forbidden legacy/blocked links
    if lower.contains("atlauncher") {
        findings.push(format!(
            "{}: forbidden legacy reference 'atlauncher' found",
            path.display()
        ));
    }

    // 3. Patreon URL validation
    let mut search_idx = 0;
    while let Some(pos) = lower[search_idx..].find("patreon.com") {
        let abs_pos = search_idx + pos;
        let slice_start = lower[..abs_pos]
            .rfind(|c: char| c.is_whitespace() || matches!(c, '"' | '\'' | '(' | '<'))
            .map(|p| p + 1)
            .unwrap_or(0);
        let slice_end = lower[abs_pos..]
            .find(|c: char| c.is_whitespace() || matches!(c, '"' | '\'' | ')' | '>' | ','))
            .map(|p| abs_pos + p)
            .unwrap_or(lower.len());
        let found_url = &content[slice_start..slice_end];
        if !found_url.starts_with(REQUIRED_PATREON_URL) {
            findings.push(format!(
                "{}: invalid Patreon support URL '{}' (must be '{}')",
                path.display(),
                found_url,
                REQUIRED_PATREON_URL
            ));
        }
        search_idx = slice_end;
    }

    // 4. Hardcoded email validation
    if !is_dist {
        for email in extract_emails(&content) {
            if email != AUTHORIZED_ADMIN_EMAIL && !email.ends_with("@example.com") {
                findings.push(format!(
                    "{}: unauthorized hardcoded email '{}' detected",
                    path.display(),
                    email
                ));
            }
        }
    }

    // 5. Shannon Entropy check on long quoted strings
    if !is_dist {
        for token in extract_quoted_tokens(&content) {
            if token.len() < 40 || token.contains(' ') {
                continue;
            }
            if token.starts_with("https://")
                || token.starts_with("http://")
                || token.starts_with("data:")
                || token.starts_with('/')
                || is_hex_64(&token)
                || file_name == "supabaseClient.js"
                || file_name == "games.json"
            {
                continue;
            }
            let entropy = shannon_entropy(&token);
            if entropy > 4.65 {
                findings.push(format!(
                    "{}: high-entropy string detected (entropy={:.2}, len={})",
                    path.display(),
                    entropy,
                    token.len()
                ));
            }
        }
    }
}

fn walk_dir(dir: &Path, is_dist: bool, findings: &mut Vec<String>) {
    let Ok(entries) = fs::read_dir(dir) else {
        return;
    };
    for entry in entries.flatten() {
        let path = entry.path();
        let name = path.file_name().and_then(|n| n.to_str()).unwrap_or("");
        if path.is_dir() {
            if matches!(
                name,
                "node_modules"
                    | "target"
                    | ".git"
                    | "backups"
                    | "tools"
                    | "wasm-shield"
                    | "rust-guard"
                    | "rust-security"
            ) {
                continue;
            }
            if !is_dist && name == "dist" {
                continue;
            }
            walk_dir(&path, is_dist, findings);
            continue;
        }

        let ext = path.extension().and_then(|e| e.to_str()).unwrap_or("");
        if matches!(ext, "js" | "ts" | "html" | "css" | "json" | "rs") {
            scan_file(&path, is_dist, findings);
        }
    }
}

pub fn run_secret_scan(root: &Path, is_dist: bool) -> Result<usize, Vec<String>> {
    let mut findings = Vec::new();
    if is_dist {
        let dist_dir = root.join("dist");
        if !dist_dir.exists() {
            return Err(vec!["dist/ directory does not exist".to_string()]);
        }
        walk_dir(&dist_dir, true, &mut findings);
    } else {
        let src_dir = root.join("src");
        let public_dir = root.join("public");
        if src_dir.exists() {
            walk_dir(&src_dir, false, &mut findings);
        }
        if public_dir.exists() {
            walk_dir(&public_dir, false, &mut findings);
        }
        if let Ok(entries) = fs::read_dir(root) {
            for entry in entries.flatten() {
                let path = entry.path();
                if path.is_file() {
                    let ext = path.extension().and_then(|e| e.to_str()).unwrap_or("");
                    if matches!(ext, "html" | "js") {
                        scan_file(&path, false, &mut findings);
                    }
                }
            }
        }
    }

    if findings.is_empty() {
        Ok(0)
    } else {
        Err(findings)
    }
}
