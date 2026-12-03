use sha2::{Digest, Sha256};
use std::cell::RefCell;
use std::collections::HashMap;
use wasm_bindgen::prelude::*;

mod generated_manifest {
    include!("../../../src/security/generated_manifest.rs");
}

thread_local! {
    static RATE_LIMIT_CACHE: RefCell<HashMap<String, f64>> = RefCell::new(HashMap::new());
}

fn sha256_hex(bytes: &[u8]) -> String {
    let mut hasher = Sha256::new();
    hasher.update(bytes);
    hasher
        .finalize()
        .iter()
        .map(|b| format!("{:02x}", b))
        .collect()
}

fn hex_to_bytes(hex: &str) -> Option<Vec<u8>> {
    if hex.len() % 2 != 0 {
        return None;
    }
    let mut out = Vec::with_capacity(hex.len() / 2);
    let bytes = hex.as_bytes();
    let mut i = 0;
    while i < bytes.len() {
        let pair = std::str::from_utf8(&bytes[i..i + 2]).ok()?;
        let val = u8::from_str_radix(pair, 16).ok()?;
        out.push(val);
        i += 2;
    }
    Some(out)
}

fn xor_decrypt(cipher: &[u8], key: &[u8]) -> Vec<u8> {
    if key.is_empty() {
        return Vec::new();
    }
    cipher
        .iter()
        .enumerate()
        .map(|(idx, b)| b ^ key[idx % key.len()])
        .collect()
}

fn is_allowed_hostname(hostname: &str) -> bool {
    let h = hostname.trim().to_ascii_lowercase();
    matches!(
        h.as_str(),
        "marco-3443.github.io" | "localhost" | "127.0.0.1" | "::1" | "[::1]"
    )
}

fn current_hostname() -> Result<String, JsValue> {
    let window = web_sys::window().ok_or_else(|| JsValue::from_str("NO_WINDOW_CONTEXT"))?;
    let location = window.location();
    let hostname = location
        .hostname()
        .map_err(|_| JsValue::from_str("HOSTNAME_READ_ERROR"))?;
    Ok(hostname)
}

#[wasm_bindgen]
pub fn verify_domain_lock() -> Result<String, JsValue> {
    let hostname = current_hostname()?;
    if !is_allowed_hostname(&hostname) {
        return Err(JsValue::from_str(&format!(
            "UNAUTHORIZED_DOMAIN: التشغيل من النطاق '{}' غير مصرح به",
            hostname
        )));
    }
    Ok(hostname)
}

#[wasm_bindgen]
pub fn verify_games_integrity(games_json_text: &str) -> Result<String, JsValue> {
    let _host = verify_domain_lock()?;

    let computed = sha256_hex(games_json_text.as_bytes());
    if !computed.eq_ignore_ascii_case(generated_manifest::GAMES_JSON_SHA256) {
        return Err(JsValue::from_str(&format!(
            "GAMES_INTEGRITY_MISMATCH: expected {}, got {}",
            generated_manifest::GAMES_JSON_SHA256,
            computed
        )));
    }

    let key = hex_to_bytes(generated_manifest::MANIFEST_KEY_HEX)
        .ok_or_else(|| JsValue::from_str("INVALID_MANIFEST_KEY"))?;
    let cipher = hex_to_bytes(generated_manifest::ENCRYPTED_MANIFEST_HEX)
        .ok_or_else(|| JsValue::from_str("INVALID_ENCRYPTED_MANIFEST"))?;
    let decrypted = xor_decrypt(&cipher, &key);
    let manifest_text = String::from_utf8(decrypted)
        .map_err(|_| JsValue::from_str("MANIFEST_DECRYPT_UTF8_ERROR"))?;

    let line_count = manifest_text.lines().filter(|l| !l.trim().is_empty()).count();
    if line_count != generated_manifest::EXPECTED_GAME_COUNT {
        return Err(JsValue::from_str("MANIFEST_COUNT_MISMATCH"));
    }

    Ok(format!("VERIFIED:{}:{}", computed, line_count))
}

#[wasm_bindgen]
pub fn generate_request_shield(action: &str, timestamp_ms: f64) -> Result<String, JsValue> {
    let host = verify_domain_lock()?;
    let clean_action = sanitize_filename(action);
    let bucket = ((timestamp_ms / 1000.0).floor() as u64) / 15;

    let mut hasher = Sha256::new();
    hasher.update(b"AGY-REQ-SHIELD::");
    hasher.update(clean_action.as_bytes());
    hasher.update(b"::");
    hasher.update(host.as_bytes());
    hasher.update(b"::");
    hasher.update(bucket.to_string().as_bytes());
    hasher.update(b"::");
    hasher.update(generated_manifest::MANIFEST_KEY_HEX.as_bytes());
    let digest = hasher
        .finalize()
        .iter()
        .take(16)
        .map(|b| format!("{:02x}", b))
        .collect::<String>();

    Ok(format!("AGY-SHIELD-{}-{}", bucket, digest))
}

#[wasm_bindgen]
pub fn verify_admin_environment() -> Result<bool, JsValue> {
    let _host = verify_domain_lock()?;
    let window = web_sys::window().ok_or_else(|| JsValue::from_str("NO_WINDOW"))?;
    let document = window
        .document()
        .ok_or_else(|| JsValue::from_str("NO_DOCUMENT"))?;

    let scripts = document.get_elements_by_tag_name("script");
    let len = scripts.length();
    for i in 0..len {
        if let Some(el) = scripts.item(i) {
            if let Some(src) = el.get_attribute("src") {
                let lower = src.trim().to_ascii_lowercase();
                if lower.starts_with("data:")
                    || lower.starts_with("blob:")
                    || lower.starts_with("javascript:")
                {
                    return Err(JsValue::from_str("DOM_TAMPER_SCRIPT_DETECTED"));
                }
                if (lower.starts_with("http://") || lower.starts_with("https://"))
                    && !lower.contains("marco-3443.github.io")
                    && !lower.contains("localhost")
                    && !lower.contains("127.0.0.1")
                {
                    return Err(JsValue::from_str("EXTERNAL_SCRIPT_INJECTION_DETECTED"));
                }
            }
        }
    }

    let iframes = document.get_elements_by_tag_name("iframe");
    if iframes.length() > 0 {
        return Err(JsValue::from_str("UNEXPECTED_IFRAME_IN_ADMIN_DOM"));
    }

    Ok(true)
}

#[wasm_bindgen]
pub fn sanitize_text(input: &str) -> String {
    let mut cleaned = String::with_capacity(input.len());
    let lower = input.to_ascii_lowercase();
    let mut skip_ranges: Vec<(usize, usize)> = Vec::new();

    for tag in ["<script", "<iframe", "<object", "<embed", "<svg"] {
        let mut idx = 0;
        while let Some(pos) = lower[idx..].find(tag) {
            let start = idx + pos;
            let end_tag = format!("</{}", &tag[1..]);
            if let Some(close_pos) = lower[start..].find(&end_tag) {
                skip_ranges.push((start, start + close_pos + end_tag.len()));
                idx = start + close_pos + end_tag.len();
            } else if let Some(gt) = lower[start..].find('>') {
                skip_ranges.push((start, start + gt + 1));
                idx = start + gt + 1;
            } else {
                skip_ranges.push((start, lower.len()));
                break;
            }
        }
    }

    let bytes = input.as_bytes();
    let mut i = 0;
    while i < bytes.len() {
        if let Some((_, end)) = skip_ranges.iter().find(|&&(s, e)| i >= s && i < e) {
            i = *end;
            continue;
        }
        let ch = input[i..].chars().next().unwrap_or('\0');
        let ch_len = ch.len_utf8();
        match ch {
            '&' => cleaned.push_str("&amp;"),
            '<' => cleaned.push_str("&lt;"),
            '>' => cleaned.push_str("&gt;"),
            '"' => cleaned.push_str("&quot;"),
            '\'' => cleaned.push_str("&#39;"),
            '\0' => {}
            _ => cleaned.push(ch),
        }
        i += ch_len;
    }

    cleaned
        .replace("javascript:", "")
        .replace("JAVASCRIPT:", "")
        .replace("onerror=", "")
        .replace("onload=", "")
}

#[wasm_bindgen]
pub fn sanitize_filename(name: &str) -> String {
    let mut out = String::with_capacity(name.len());
    let mut prev_dot = false;
    for ch in name.chars() {
        if ch.is_ascii_alphanumeric() || ch == '_' || ch == '-' {
            out.push(ch);
            prev_dot = false;
        } else if ch == '.' {
            if !prev_dot {
                out.push('.');
            }
            prev_dot = true;
        } else {
            out.push('_');
            prev_dot = false;
        }
    }
    let trimmed = out.trim_matches('.').to_string();
    if trimmed.is_empty() {
        "upload.png".to_string()
    } else {
        trimmed
    }
}

#[wasm_bindgen]
pub fn is_admin_email(email: &str) -> bool {
    email.trim().eq_ignore_ascii_case("fortnite136we@gmail.com")
}

#[wasm_bindgen]
pub fn verify_game_entry(download_url: &str, sha256: &str) -> bool {
    let url = download_url.trim();
    if url.is_empty() || url == "#" {
        return true;
    }
    let valid_url =
        url.starts_with("https://github.com/marco-3443/arabic-game-localizations/releases/download/");
    let sha = sha256.trim();
    let valid_sha = sha.len() == 64 && sha.chars().all(|c| c.is_ascii_hexdigit());
    valid_url && valid_sha
}

#[wasm_bindgen]
pub fn check_rate_limit(action: &str, now_ms: f64) -> bool {
    RATE_LIMIT_CACHE.with(|cache| {
        let mut map = cache.borrow_mut();
        if let Some(&prev_ms) = map.get(action) {
            if (now_ms - prev_ms) < 2500.0 {
                return false;
            }
        }
        map.insert(action.to_string(), now_ms);
        true
    })
}
